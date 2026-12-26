import * as T from 'three'

// A warm rectangular key light, a cool skylight and a narrow rim light.
// The spherical radiance map is local, including the reflections on glass
// and enamel. Three filters it once for each roughness level.
export function softboxes(scene: T.Scene) {
  const width = 256,
    height = 128
  const pixels = new Float32Array(width * height * 4)
  const fade = (x: number, extent: number) =>
    1 - T.MathUtils.smoothstep(Math.abs(x), extent * 0.8, extent)
  for (let i = 0; i < width * height; i++) {
    const u = ((i % width) + 0.5) / width,
      v = (Math.floor(i / width) + 0.5) / height
    const key = fade(u - 0.822, 0.068) * fade(v - 0.647, 0.107)
    const rim = fade(u - 0.31, 0.045) * fade(v - 0.557, 0.155)
    const strip = fade(u - 0.605, 0.017) * fade(v - 0.593, 0.12)
    const sky = T.MathUtils.smoothstep(v, 0.48, 0.95)
    pixels[i * 4] = 0.19 + sky * 0.66 + key * 10 + rim * 7 + strip * 4.5
    pixels[i * 4 + 1] = 0.138 + sky * 0.91 + key * 9.28 + rim * 4.8 + strip * 5
    pixels[i * 4 + 2] = 0.105 + sky * 1.21 + key * 8 + rim * 3.1 + strip * 6
    pixels[i * 4 + 3] = 1
  }
  const texture = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  scene.environment = texture
  scene.environmentIntensity = 0.278
  return () => {
    scene.environment = null
    texture.dispose()
  }
}

// Coordinates precede skinning, so the nap moves with the character.
// Fading subpixel detail limits sparkle on small screens.
const fibers = `
 varying vec3 vCloth;
 float grain(vec3 p){
   p=fract(p*vec3(.1031,.1077,.0973));
   p+=dot(p,p.yzx+31.91);
   return fract((p.x+p.y)*p.z);
 }
 float fleck(vec3 p){
   vec3 q=floor(p), f=fract(p);
   f=f*f*(3.0-2.0*f);
   return mix(
     mix(mix(grain(q),grain(q+vec3(1,0,0)),f.x),
         mix(grain(q+vec3(0,1,0)),grain(q+vec3(1,1,0)),f.x),f.y),
     mix(mix(grain(q+vec3(0,0,1)),grain(q+vec3(1,0,1)),f.x),
         mix(grain(q+vec3(0,1,1)),grain(q+1.0),f.x),f.y),f.z)-.5;
 }`

function textile(mat: T.MeshStandardMaterial, woven: boolean) {
  mat.customProgramCacheKey = () => (woven ? 'woven-v1' : 'plush-v1')
  mat.roughness = woven ? 0.71 : 0.855
  mat.metalness = 0
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vCloth;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=position;')
    shader.fragmentShader =
      fibers +
      '\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float nap=1.0-smoothstep(.013,.055,length(fwidth(vCloth)));
     float edge=pow(1.0-clamp(dot(normal,geometryViewDir),0.0,1.0),2.2);
     float sheen=.52+.48*normal.y;
     ${
       woven
         ? `
      float stitch=sin(vCloth.x*206.0+vCloth.y*86.0)*sin(vCloth.y*198.0-vCloth.x*94.0);
      outgoingLight*=1.0+nap*(.075*stitch+.12*fleck(vCloth*64.));
      outgoingLight+=vec3(.08,.25,.235)*edge*sheen;
     `
         : `
      vec3 direction=vec3(vCloth.x-.35*vCloth.y*vCloth.x,vCloth.y,vCloth.z);
      float strands=fleck(direction*vec3(68.,18.,64.));
      float fuzz=fleck(direction*vec3(128.,40.,121.));
      outgoingLight*=1.0+nap*(.265*strands+.135*fuzz)+.053*fleck(vCloth*10.);
      outgoingLight+=(diffuseColor.rgb*.32+vec3(.54,.347,.20))*edge*sheen*(.89+nap*strands*.67);
     `
     }
     #include <opaque_fragment>
   `,
      )
  }
}
export function finishActor(group: T.Group, fox: boolean) {
  group.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    for (const mat of [node.material].flat()) {
      if (!(mat instanceof T.MeshStandardMaterial)) continue
      if (fox && ['f97824', 'fff0ce', '74392b', 'ad5027', '0cb6a4'].includes(mat.name))
        textile(mat, mat.name === '0cb6a4')
      if (mat.name === '22213c') mat.roughness = 0.153
      if (!fox && mat.name === '0cb6a4') mat.roughness = 0.27
    }
  })
}

// Use object coordinates on the lathed fruit to avoid a seam on its back.
// A softly mottled base remains visible when fine details are subpixel.
export function wax(material: T.MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'fruit-skin-v1'
  material.roughness = 0.295
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vCloth;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=position;')
    shader.fragmentShader =
      fibers +
      '\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     float detail=1.-smoothstep(.022,.082,length(fwidth(vCloth)));
     float flecks=fleck(vCloth*vec3(33.,32.,30.));
     float blush=fleck(vCloth*vec3(8.,3.,8.));
     float speck=detail*smoothstep(.307,.41,flecks);
     diffuseColor.rgb*=1.+.194*blush+.11*flecks*detail;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.66,.28),speck*.34);
     roughnessFactor=clamp(.29+.101*blush+.12*detail*flecks,.19,.39);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     float rim=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),2.5);
     outgoingLight+=rim*vec3(.18,.115,.076)*(.68+.32*normal.y);
     #include <opaque_fragment>
   `,
        )
  }
}
