import * as T from 'three'
import { stream } from './garden'

const pi = Math.PI
// An orthographic matte behind the volumetric set. Distances are in stage units.
export function horizon(ctx: CanvasRenderingContext2D, id: string, width: number, low: boolean) {
  const random = stream(3001)
  const fill = (x: number, y: number, r: number, inner: string, outer: string) => {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, r)
    halo.addColorStop(0, inner)
    halo.addColorStop(1, outer)
    ctx.fillStyle = halo
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  if (id === 'shapes') {
    // Dust lanes with a luminous core and diffuse reflected colours towards the edge.
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < (low ? 64 : 180); i++) {
      const x = random() * width,
        t = x / width
      const y = 2.15 + (t - 0.5) * 3.7 + Math.sin(t * 9.1 + 1.6) * 0.59 + (random() - 0.5) * 1.2
      fill(
        x,
        y,
        0.12 + random() ** 2 * 1.25,
        ['#cf6ed62b', '#69bde42b', '#fff9cf1f'][i % 3],
        '#30296200',
      )
    }
    for (let i = 0; i < width * 5; i++) {
      const x = random() * width,
        y = random() * 5
      if (i % 4 === 0) fill(x, y, 0.12 + random() * 0.16, '#adeeff6e', '#9093ec00')
      ctx.fillStyle = i % 3 ? '#d7efffbc' : '#fff2baee'
      ctx.fillRect(x, y, 0.025, 0.025)
    }
    ctx.globalCompositeOperation = 'source-over'
    return
  }
  const coast = id === 'lagoon',
    sea = id === 'reef',
    pine = ['habitats', 'seasons', 'spring', 'summer', 'autumn'].includes(id)
  const sun = width * (coast ? 0.726 : 0.785)
  if (sea) {
    fill(width * 0.31, -0.35, 4.25, '#ebfff6d6', '#daffff00')
    for (let j = 0; j < width * 3; j++) {
      const x = random() * width
      const g = ctx.createLinearGradient(x, 0, x, 3.6)
      g.addColorStop(0, '#e1fff966')
      g.addColorStop(1, '#e1fffd00')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 0.02 + random() * 0.24, 0)
      ctx.lineTo(x - 1.1, 4)
      ctx.lineTo(x - 2.04, 4)
      ctx.fill()
    }
    for (let j = 0; j < 64; j++)
      fill(random() * width, random() * 5, 0.017 + 0.054 * random(), '#dbfff3bf', '#b2e4eb00')
  } else {
    fill(sun, coast ? 2.12 : 1.22, 4.4, '#ffe29ce8', '#ffe3b000')
    fill(sun, coast ? 2.12 : 1.22, 1.52, '#fffcccea', '#fffcc300')
    ctx.fillStyle = '#fffcea'
    ctx.beginPath()
    ctx.arc(sun, coast ? 2.12 : 1.22, coast ? 0.69 : 0.515, 0, 2 * pi)
    ctx.fill()
    for (let j = 0; j < Math.ceil(width * 0.42); j++) {
      const x = random() * width,
        h = 0.3 + random() * 1.51
      ctx.save()
      ctx.translate(x, h)
      ctx.scale(1.7 + random(), coast ? 0.106 : 0.29)
      for (let k = 0; k < 8; k++)
        fill(
          random() - 0.5,
          random() * 0.35,
          0.18 + random() * 0.62,
          coast ? '#ffede78f' : '#fffdeeb3',
          '#fffaf400',
        )
      ctx.restore()
    }
  }
  // Staggered ridges. Never put a high-contrast silhouette behind the work area.
  const layers = coast
    ? ['#c995ad80', '#996f95a6', '#746790ae']
    : sea
      ? ['#2078a33a', '#12678f56', '#126686ab']
      : id === 'seasons'
        ? ['#adc4ed80', '#9ab5d9a8', '#6f96c5cb']
        : ['#7299bd5e', '#618f9b85', '#599974a5']
  for (const [k, c] of layers.entries()) {
    const yAt = (x: number) =>
      2.15 +
      k * 0.58 +
      0.41 * Math.sin(x * 0.47 + 1.7 * k) +
      0.24 * Math.sin(x * 1.2 + k) +
      0.096 * Math.cos(x * 3 + k) +
      (coast ? 1.3 * Math.exp(-(((sun - x) / 3) ** 2)) : 0)
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.moveTo(0, 8)
    for (let x = 0; x < width + 0.1; x += 0.093) {
      const y = yAt(x) + 0.09 * random()
      ctx.lineTo(x, y)
      if (pine && k !== 0) {
        const size = 0.08 + random() * 0.39
        ctx.lineTo(x + 0.046, y - size)
        ctx.lineTo(x + 0.093, y)
      }
    }
    ctx.lineTo(width, 8)
    ctx.fill()
  }
  if (!sea) fill(sun, 2.5, 2.5, coast ? '#ffcc8888' : '#ffed9369', '#fff2ca00')
}

type Pattern = 'wood' | 'grass' | 'tide' | 'sand' | 'stone' | 'moon' | 'water' | 'snow' | 'wall'
const layers: Record<Pattern, string> = {
  wood: `
    vec2 plank=vec2(p.x*.205,p.y*.705);
    plank.x+=floor(plank.y)*.371;
    vec2 edge=abs(fract(plank)-.5);
    float joint=(1.-smoothstep(.484,.50,edge.x))*(1.-smoothstep(.438,.50,edge.y));
    float strip=n(floor(plank)*.131);
    float grain=n(vec2(p.x*.029,p.y*.46+sin(p.x*.9)*.011+medium*.034));
    float lines=sin(101.*grain)*.014+sin(37.*grain)*.033;
    pigment*=vec3(1.01,.95,.89)*(.85+.21*strip+.25*grain+lines)*(.80+.20*joint);
    // Daylight crossing the floor through four panes of a tall window.
    vec2 pane=vec2(p.x+p.y*.53,p.y-p.x*.23)*vec2(.163,.108);
    vec2 sash=abs(fract(pane+.3)-.5);
    float pool=(1.-smoothstep(.358,.49,sash.x))*(1.-smoothstep(.347,.49,sash.y));
    float sunspot=smoothstep(-.36,.82,sin(p.x*.495+p.y*.31+1.5))*(.42+.58*pool);
    pigment*=mix(vec3(.72,.74,.89),vec3(1.48,1.29,1.05),sunspot);
    pigment+=vec3(.109,.075,.036)*pool*sunspot;
  `,
  grass: `
    float dapple=n(p*.0032+vec2(.018,.036))+sin(p.x*.52+p.y*.379)*.19;
    float shade=smoothstep(.09,.94,large*.21+dapple*.66+medium*.125);
    pigment*=mix(vec3(.49,.63,.65),vec3(1.18,1.13,.97),shade);
    vec2 grove=p*.005+vec2(.006*sin(.27*t),.002*cos(.47*t));
    float canopy=n(grove)*.67+n(grove*2.79)*.33;
    float shadePatch=smoothstep(.28,.66,canopy+medium*.15);
    pigment*=mix(vec3(.55,.74,.89),vec3(1.31,1.14,.91),shadePatch)*(.91+.18*fine);
    pigment+=vec3(.26,.25,.08)*smoothstep(.82,1.,fine)*shadePatch;
  `,
  snow: `
    pigment*=mix(vec3(.61,.72,.98),vec3(1.14,1.05,1.),smoothstep(.12,.9,large+.14*medium));
    pigment+=smoothstep(.86,.96,fine)*.28;
  `,
  moon: `
    pigment*=.35+.47*n(p*.0025)+.28*large+.15*medium+.122*fine;
    vec2 cells=p*vec2(.38,.52);
    float crater=length(fract(cells)-.5);
    float rim=smoothstep(.107,.18,crater)*(1.-smoothstep(.19,.267,crater));
    float moonPatch=smoothstep(.41,.81,n(floor(cells)*.19));
    pigment*=1.+moonPatch*(.44*rim-.42*(1.-smoothstep(.11,.18,crater)));
    pigment+=vec3(.052,.04,.12)*smoothstep(-1.,-0.1,p.y*.09);
  `,
  stone: `
    vec2 tile=p*vec2(.57,.79);
    tile.x+=floor(tile.y)*.5;
    float edge=length(pow(abs(fract(tile)-.5),vec2(4.)));
    pigment*=(1.-.34*smoothstep(.049,.07,edge))*(.74+.22*n(floor(tile)*.149)+.15*medium+.09*fine);
    float awning=smoothstep(-.12,.36,sin(p.y*.42+p.x*.56+.35));
    pigment*=mix(vec3(.67,.73,.84),vec3(1.14,1.08,.96),awning);
    pigment+=vec3(.11,.082,.059)*smoothstep(.036,.047,edge)*(1.-smoothstep(.047,.056,edge));
  `,
  sand: `
    float ripple=sin(6.*p.y+sin(p.x*1.35)*1.24+medium*2.);
    pigment*=.78+.19*large+.18*fine+.047*ripple;
  `,
  tide: `
    vec2 q=p*vec2(.019,.013);
    float flow=n(q+vec2(t*.012,t*.024));
    float tide=n(q*.74+vec2(.6,-t*.021));
    float light=1.-smoothstep(.012,.121,abs(flow+tide-1.));
    pigment*=mix(vec3(.44,.71,.82),vec3(1.13,1.12,.95),.19*medium+.28*large+.44*n(p*.0032));
    float beam=pow(.5+.5*sin(p.x*1.634-p.y*.43+1.86*flow+t*.23),6.);
    pigment+=vec3(.29,.32,.21)*light*(.85-.25*large)+vec3(.066,.173,.209)*beam;
    pigment*=mix(vec3(.36,.71,1.),vec3(1.,1.,1.),smoothstep(-12.,-4.,p.y));
    pigment*=.94+.12*fine;
    pigment=mix(pigment,vec3(.048,.419,.542),.81*smoothstep(1.,17.,-p.y));
  `,
  water: `
    vec2 q=p*vec2(.027,.163);
    float wobble=n(q*.61+t*vec2(.0035,.0083));
    float bright=n(q+vec2(t*.0022,.016*t)+wobble*.084);
    float crest=sin(q.y*24.1+wobble*4.6+1.2*t);
    float mirror=exp(-abs(p.x-mmSpan*.226)*.88);
    vec3 water=mix(vec3(.025,.369,.48),vec3(.213,.77,.679),smoothstep(-16.,-6.,p.y));
    pigment=water*(.64+.48*bright+.18*crest);
    pigment=mix(pigment,vec3(1.,.515,.313),.42*mirror+.33*smoothstep(9.,16.,-p.y));
    pigment+=vec3(1.,.83,.56)*(.21+1.36*mirror)*smoothstep(.85,1.05,bright+.32*crest);
    float beach=p.y+7.34+sin(p.x*1.37)*.21+.34*sin(t*.85+medium*2.);
    pigment=mix(pigment,vec3(.96,.91,.74),.78*smoothstep(-.49,.08,beach)*(.6+.53*bright));
    pigment=mix(pigment,vec3(.91,.586,.331)*(.84+.28*fine),smoothstep(.0,.19,beach));
  `,
  wall: `
    float weave=sin(p.x*2.79)*sin(p.y*2.79);
    float stripe=smoothstep(.265,.52,sin(p.x*.87+p.y*.45));
    float pool=.9+.10*stripe;
    pigment*=pool*(.81+.10*large+.046*weave+.073*fine);
    pigment*=mix(vec3(.64,.62,.67),vec3(1.25,1.19,1.09),smoothstep(.0,4.,p.y));
    vec2 window=abs(fract(vec2(p.x+p.y*.64,p.y)*vec2(.24,.41))-.5);
    float pane=(1.-smoothstep(.358,.494,window.x))*(1.-smoothstep(.36,.49,window.y));
    pigment+=vec3(.195,.157,.086)*smoothstep(.32,.91,sin(.61*p.x+p.y*.38))*(.53+.63*pane);
  `,
}

// The same 128² height field feeds different frequencies. It uses mipmaps to prevent
// flicker on a narrow phone. Ground and walls both receive the real set shadows.
export function surface(
  root: T.Group,
  id: string,
  width: number,
  base: number,
  wall: number | undefined,
) {
  const rng = stream(43)
  const field = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 }, () => rng() * 256),
    128,
    128,
    T.RedFormat,
  )
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = true
  field.needsUpdate = true
  const time = { value: 0 }
  const planes: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>[] = []
  function mesh(pattern: Pattern, color: number, back = false) {
    const w = width + 2,
      h = back ? 10 : 23
    const material = new T.MeshStandardMaterial({
      color,
      map: field,
      roughness: pattern === 'water' ? 0.38 : 0.85,
    })
    material.customProgramCacheKey = () => 'surface-' + pattern
    material.onBeforeCompile = (shader) => {
      shader.uniforms.mmClock = time
      shader.uniforms.mmSpan = { value: width }
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        float t=mmClock;
        vec2 p=(vMapUv-.5)*vec2(mmSpan+2.,${back ? 10 : -23}.0)+vec2(0.,${back ? '4.' : '-5.5'});
        float large=n(p*.016);
        float medium=n(p*.055);
        float fine=n(p*.48);
        vec3 pigment=diffuseColor.rgb;
        ${layers[pattern]}
        pigment*=.96+.04*large;
        float edgeFade=smoothstep(.27,.52,abs(p.x)/mmSpan);
        diffuseColor.rgb=pigment*mix(vec3(1.),vec3(.71,.75,.83),edgeFade);
      `,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
        uniform float mmClock,mmSpan;
        float n(vec2 pos){return texture2D(map,pos).r;}
        void main() {`,
      )
    }
    const geo = new T.PlaneGeometry(w, h)
    const plane = new T.Mesh(geo, material)
    if (back) plane.position.set(0, 4, -13.2)
    else {
      plane.rotation.x = -Math.PI / 2
      plane.position.set(0, wall || id === 'market' ? 0.034 : 0, -5.5)
    }
    plane.receiveShadow = true
    root.add(plane)
    planes.push(plane)
  }
  const kinds: Record<string, Pattern> = {
    reef: 'tide',
    lagoon: 'water',
    seasons: 'snow',
    shapes: 'moon',
    market: 'stone',
    travel: 'stone',
    compare: 'sand',
  }
  mesh(wall ? 'wood' : (kinds[id] ?? 'grass'), base)
  if (wall) mesh('wall', wall, true)
  return {
    update(seconds: number) {
      time.value = seconds
    },
    dispose() {
      for (const plane of planes) {
        plane.removeFromParent()
        plane.geometry.dispose()
        plane.material.dispose()
      }
      field.dispose()
    },
  }
}
