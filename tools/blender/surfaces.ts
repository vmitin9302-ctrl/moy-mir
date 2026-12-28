import { groom } from './pile'
import type { GuideId } from '../../packages/character-system/guideData'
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
  mat.customProgramCacheKey = () => (woven ? 'woven-v2' : 'plush-v2')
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
      outgoingLight*=1.0+nap*(.128*stitch+.124*fleck(vCloth*64.));
      outgoingLight+=vec3(.08,.25,.235)*edge*sheen;
     `
         : `
      vec3 direction=vec3(vCloth.x-.35*vCloth.y*vCloth.x,vCloth.y,vCloth.z);
      float strands=fleck(direction*vec3(68.,18.,64.));
      float fuzz=fleck(direction*vec3(128.,40.,121.));
      outgoingLight*=1.0+nap*(.31*strands+.146*fuzz)+.075*fleck(vCloth*10.);
      outgoingLight+=(diffuseColor.rgb*.41+vec3(.73,.423,.248))*edge*sheen*(.96+nap*strands*.83);
     `
     }
     #include <opaque_fragment>
   `,
      )
  }
}
export function finishActor(group: T.Group, fox: boolean, id?: GuideId, detail = true) {
  group.traverse((node) => {
    if (!(node instanceof T.Mesh)) return
    for (const mat of [node.material].flat()) {
      if (!(mat instanceof T.MeshStandardMaterial)) continue
      if (
        id &&
        id !== 'tosha' &&
        id !== 'luchik' &&
        id !== 'bip' &&
        !['22213c', 'fffdfa', 'ffbd32', '79cddc', 'ff9981', '768b9d'].includes(mat.name)
      )
        textile(mat, ['0cb6a4', 'ec6961', '5887c5', '9579ce'].includes(mat.name))
      if (fox && ['f97824', 'fff0ce', '74392b', 'ad5027', '0cb6a4'].includes(mat.name))
        textile(mat, mat.name === '0cb6a4')
      if (mat.name === '22213c') mat.roughness = 0.24
      if (mat.name === 'fffdfa') mat.roughness = 0.32
      if (id === 'bip' || (!fox && !id) || id === 'tosha') {
        if (['0cb6a4', '79cddc', '234563', 'fffbef', 'ffbd32', 'c8eff6'].includes(mat.name)) {
          mat.roughness = 0.26
          mat.metalness = 0.13
          mat.customProgramCacheKey = () => 'enamel-cab'
          mat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
              vec3 sky = reflect(-geometryViewDir,normal);
              float strip = smoothstep(.39,.47,sky.y) * (1.-smoothstep(.64,.76,sky.y));
              float rim = pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
              outgoingLight += vec3(.208,.279,.311)*strip*smoothstep(.25,.79,sky.z) + rim*vec3(.48,.34,.21);
              #include <opaque_fragment>
            `,
            )
          }
        }
        if (['ffeca4', '49ccec', 'ffdb65', 'fca53c'].includes(mat.name))
          mat.emissive.copy(mat.color).multiplyScalar(0.44)
      }
    }
  })
  if (detail) groom(group, id ?? (fox ? 'luchik' : 'tosha'))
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
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.66,.28),speck*.21);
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

// The GLB finish is shared by all clones of a teaching piece. Never decorate
// the instanced scenery here: its geometry and shader belong to the world.
const finished = new WeakSet<T.Material>()
export function finishLessonPiece(group: T.Object3D) {
  group.traverse((node) => {
    if (!(node instanceof T.Mesh) || node instanceof T.InstancedMesh) return
    const material = node.material
    if (!(material instanceof T.MeshStandardMaterial) || finished.has(material)) return
    finished.add(material)
    if (material.name === 'Felt') return textile(material, false)
    if (material.name === 'Fruit') return wax(material)
    const grain = material.name === 'Carved' || material.name === 'Matte'
    const brush = material.name === 'Brass'
    material.customProgramCacheKey = () => (grain ? 'carving-1' : brush ? 'medal-1' : 'toy-1')
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 vCloth;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvCloth=position;',
        )
      shader.fragmentShader =
        fibers +
        '\n' +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `
        #include <roughnessmap_fragment>
        float fineCoverage=1.-smoothstep(.028,.126,length(fwidth(vCloth)));
        ${
          grain
            ? `
          float veins=sin(vCloth.y*63.+3.*sin(vCloth.x*3.9+vCloth.z*7.)+5.*fleck(vCloth*vec3(3.,9.,4.)));
          diffuseColor.rgb*=1.+.071*fineCoverage*veins+.13*fleck(vCloth*vec3(4.,10.,5.));
          roughnessFactor+=.064*veins*fineCoverage;`
            : brush
              ? `
          roughnessFactor+=.06*fineCoverage*sin(121.*length(vCloth.xy));
          diffuseColor.rgb*=1.+.035*fineCoverage*sin(49.*vCloth.x+37.*vCloth.y);`
              : `
          roughnessFactor+=.047*fineCoverage*fleck(vCloth*19.);
        `
        }
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        // Broad warm reflection above a cool ground bounce, with a thin
        // secondary highlight along the rounded edges of the toys.
        vec3 reflected=reflect(-geometryViewDir,normal);
        float rimLight=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),2.8);
        float enamel=1.-smoothstep(.2,.66,roughnessFactor);
        float ribbon=smoothstep(.63,.72,reflected.y)*(1.-smoothstep(.83,.91,reflected.y))*smoothstep(.1,.8,reflected.z);
        outgoingLight+=rimLight*vec3(.184,.126,.068)*(.47+.53*normal.y)
          +enamel*ribbon*vec3(.116,.116,.097);
        outgoingLight+=vec3(.036,.049,.062)*max(0.,-normal.y)*enamel;
        #include <opaque_fragment>
      `,
          )
    }
  })
}

// Rounded edge, fine inset and warm underside. The object-space distance field
// follows the native button, so the outline scales with the answer card.
export function panelGlaze(material: T.MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'lesson-enamel-2'
  material.roughness = 0.52
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 vPanel;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPanel=position;')
    shader.fragmentShader =
      'varying vec3 vPanel;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 edge=abs(vPanel.xy)-vec2(.745);
      float distanceToEdge=.255-length(max(vec2(0.),edge))-min(max(edge.x,edge.y),0.);
      float filterWidth=max(.002,fwidth(distanceToEdge));
      float trim=1.-smoothstep(.008,.012+filterWidth,abs(distanceToEdge-.091));
      float outer=1.-smoothstep(.001,.068,distanceToEdge);
      float crest=smoothstep(.014,.068,distanceToEdge)*(1.-smoothstep(.072,.181,distanceToEdge));
      diffuseColor.rgb*=1.+.047*vPanel.y;
      diffuseColor.rgb*=1.-vec3(.035,.17,.28)*trim-.19*outer;
      diffuseColor.rgb+=vec3(.104,.082,.069)*crest;
    `,
      )
  }
}
