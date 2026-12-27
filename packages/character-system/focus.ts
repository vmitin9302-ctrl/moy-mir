import * as T from 'three'
import { lightRig } from './garden'
import { landscape } from './landscapes'

// Render the live scenery at a separate cadence, behind the in-focus toys.
// The lens softens distant edges. No text, eye or interactive object is filtered.
export function focus(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  camera: T.OrthographicCamera,
  level: 'high' | 'medium' | 'low',
) {
  const direct = level === 'low'
  const back = direct ? scene : new T.Scene()
  const target = direct ? null : new T.WebGLRenderTarget(1, 1)
  const releaseLight = direct ? null : lightRig(back, renderer, level === 'high', 18, false)
  const geometry = new T.PlaneGeometry(2, 2)
  const material = new T.ShaderMaterial({
    uniforms: {
      picture: { value: target?.texture },
      radius: { value: new T.Vector2() },
      mist: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st;
   void main(){ st=uv; gl_Position=vec4(position.xy,1.0,1.0); }`,
    fragmentShader: `varying vec2 st;
   uniform sampler2D picture;
   uniform vec2 radius;
   uniform float mist;
   void main(){
     float away=smoothstep(.04,.78,st.y);
     vec2 d=radius*(.35+.91*away);
     vec3 sum=texture2D(picture,st).rgb*4.;
     sum+=texture2D(picture,st+vec2(d.x,0.)).rgb*2.;
     sum+=texture2D(picture,st-vec2(d.x,0.)).rgb*2.;
     sum+=texture2D(picture,st+vec2(0.,d.y)).rgb*2.;
     sum+=texture2D(picture,st-vec2(0.,d.y)).rgb*2.;
     sum+=texture2D(picture,st+d).rgb;
     sum+=texture2D(picture,st-d).rgb;
     sum+=texture2D(picture,st+vec2(d.x,-d.y)).rgb;
     sum+=texture2D(picture,st+vec2(-d.x,d.y)).rgb;
     float soft=1.-smoothstep(.14,.48,abs(st.y-.49));
     vec3 base=sum/16.;
     float edge=smoothstep(.34,.76,length((st-.5)*vec2(1.05,.90)));
     vec3 color=mix(base,vec3(1.,.92,.81),mist*soft);
     float brightness = dot(base,vec3(.299,.587,.114));
     color = mix(vec3(brightness),color,1.05);
     color*=mix(vec3(.89,.944,1.055),vec3(1.05,1.023,1.),smoothstep(.15,.76,brightness));
     color*=1.-.38*edge;
     color+=vec3(.019,.014,.008)*pow(st.y,3.)*(1.-edge);
     gl_FragColor=vec4(color,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  const screen = new T.Mesh(geometry, material)
  screen.frustumCulled = false
  screen.renderOrder = -1000
  if (target) scene.add(screen)
  let last = -1,
    set: ReturnType<typeof landscape> | undefined
  return {
    layout(environment: string, span: number) {
      set?.dispose()
      set = landscape(back, environment, span, level)
      renderer.shadowMap.needsUpdate = true
      if (target) {
        const h = Math.round(Math.min(renderer.domElement.height * 0.73, level === 'high' ? 930 : 565))
        target.setSize(Math.round((span * h) / 10), h)
        const narrow = span < 12
        const r = narrow ? 1.05 : 0.64
        material.uniforms.radius.value.set(r / target.width, r / target.height)
        material.uniforms.mist.value = environment === 'shapes' ? 0.008 : narrow ? 0.095 : 0.026
      }
      last = -1
    },
    render(time: number) {
      if (!direct && time - last < 1 / 24) return
      last = time
      set?.tick(time)
      if (!target) return
      renderer.setRenderTarget(target)
      renderer.render(back, camera)
      renderer.setRenderTarget(null)
    },
    dispose() {
      set?.dispose()
      releaseLight?.()
      target?.dispose()
      geometry.dispose()
      material.dispose()
      scene.remove(screen)
    },
  }
}
