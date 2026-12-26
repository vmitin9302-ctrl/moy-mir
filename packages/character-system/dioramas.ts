import * as T from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { studio, type Kit } from './garden'
import { grove, road } from './nature'

const urls = import.meta.glob<string>('../../art/workshop/web/*.web.glb', {
  eager: true,
  query: '?url',
  import: 'default',
})
export async function teachingObject(key: string) {
  const url = urls['../../art/workshop/web/' + key + '.web.glb']
  if (!url) throw new Error('Нет учебной модели')
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  const bounds = new T.Box3().setFromObject(scene),
    size = bounds.getSize(new T.Vector3())
  const group = new T.Group()
  scene.position.sub(bounds.getCenter(new T.Vector3()))
  group.scale.setScalar(1 / Math.max(size.x, size.y))
  group.add(scene)
  return group
}

const casts: Record<string, string> = {
  shapes: 'rocket0 rocket1 rocket2 rocket3 circle triangle square',
  habitats: 'bird fish squirrel pond nest hollow',
  letters: 'poppy catfish house juice smoke bridge cheese em es de',
  counting: 'ball duck car one two three four five',
  emotions: 'glad sad surprised asking quiet drink help rest friend nearby',
  routine: 'rabbit0 rabbit1 rabbit2 rabbit3 rabbit4 coat socks boots cap pack scarf shoes sandals',
  compare: 'dino',
  market: 'bear apple pear bun carrot honey price1 price2 price3 price4 price5',
  travel: 'bus train ship plane',
  seasons: '',
  palette: '',
  reef: 'fish',
}
const colors: Record<string, number> = {
  red: 0xe23e40,
  white: 0xffffff,
  blue: 0x1971df,
  yellow: 0xffcf13,
  orange: 0xff7915,
  green: 0x36aa52,
  violet: 0x8b46ce,
  pink: 0xff82ae,
  blank: 0xd2d7e1,
}
const cream = 0xffefcb,
  teal = 0x0b948d,
  berry = 0xf05c62,
  navy = 0x243857,
  gold = 0xffb831
const seasons = ['winter', 'spring', 'summer', 'autumn']
const positions = ['above', 'below', 'inside', 'between']

export function disposeModel(root: T.Object3D) {
  root.traverse((node) => {
    if (node instanceof T.SkinnedMesh) node.skeleton.dispose()
    if (node instanceof T.Mesh) {
      node.geometry.dispose()
      for (const m of [node.material].flat()) m.dispose()
    }
  })
}

function footprints(b: Kit, kind: string, l: number, r: number, show: boolean) {
  const { put } = b
  const size = kind === 'size',
    n = Math.max(l, r)
  function paw(x: number, y: number, s: number, left: boolean, z: number) {
    const color = left ? 0x2475b5 : 0xad4a26
    put('puff', color, x, y - 0.23 * s, z, 0.75 * s, 0.54 * s, 0.2 * s)
    for (const i of [-1, 0, 1]) {
      put(
        'puff',
        color,
        x + i * 0.56 * s,
        y + (0.61 - 0.24 * Math.abs(i)) * s,
        z,
        0.225 * s,
        0.29 * s,
        0.2 * s,
        -i * 0.42,
      )
    }
  }
  put('block', 0xffdda5, 0, 0, -0.54, 2.25, 1, 0.2)
  if (size) {
    for (const [x, v] of [
      [-1.1, l],
      [1.1, r],
    ]) {
      paw(show ? 0 : x, 0, v / 108, x < 0, show && v === Math.min(l, r) ? 0.42 : 0)
      if (show) put('puff', x < 0 ? 0x2475b5 : 0xad4a26, x * 1.6, 0, 0, 0.185, 0.185, 0.16)
    }
  } else {
    for (let i = 0; i < n; i++) {
      const y = ((n - 1) / 2 - i) * 0.45
      if (i < l) paw(-1.15, y, 0.23, true, 0)
      if (i < r) paw(1.15, y, 0.23, false, 0)
      if (show) {
        if (i < Math.min(l, r)) put('block', teal, 0, y, 0, 0.87, 0.03, 0.04)
        else put('ring', berry, i < l ? -1.15 : 1.15, y, 0, 0.238, 0.238, 0.56)
      }
    }
  }
}

function easel({ put }: Kit, blend: string, filled: boolean) {
  const x = 0.35
  for (const side of [-1, 1])
    put('block', 0xa36437, x + side * 0.52, -0.04, -0.35, 0.07, 0.96, 0.06, side * 0.42)
  put('block', 0xe7a35f, x, 0.04, -0.2, 1.16, 0.805, 0.11)
  put('block', 0xfffdf2, x, 0.04, -0.06, 1.11, 0.754, 0.05)
  put('block', 0x9d5634, x, -0.74, 0.06, 1.2, 0.06, 0.14)
  const base = filled ? colors[blend] : 0xcbd1d8
  if (blend === 'orange') {
    put('puff', base, x, -0.01, 0.08, 0.46, 0.46, 0.32)
    put('puff', 0x7cb751, x + 0.17, 0.45, 0.14, 0.24, 0.105, 0.07, 0.42)
  } else if (blend === 'green') {
    put('puff', base, x, 0, 0.14, 0.34, 0.72, 0.14, -0.8)
    put('block', filled ? 0xb5ed75 : 0x798e8a, x - 0.12, -0.1, 0.29, 0.03, 0.61, 0.02, -0.8)
  } else if (blend === 'violet') {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3 - j; i++)
        put('puff', base, x + (i - 1 + j / 2) * 0.32, 0.21 - j * 0.3, 0.17, 0.185, 0.185, 0.18)
    put('puff', 0x8abc56, x + 0.2, 0.48, 0.14, 0.25, 0.1, 0.07, 0.38)
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      put('puff', base, x + 0.35 * Math.cos(a), 0.04 + 0.35 * Math.sin(a), 0.1, 0.24, 0.18, 0.18, a)
    }
    put('puff', gold, x, 0.04, 0.24, 0.215, 0.215, 0.18)
  }
  // Rainbow, the little drawing pencil
  put('post', gold, -1.25, -0.23, 0.18, 0.31, 0.57, 0.28)
  put('peak', 0xffd699, -1.25, 0.57, 0.18, 0.305, 0.34, 0.28)
  put('peak', navy, -1.25, 0.813, 0.18, 0.106, 0.128, 0.1)
  put('post', 0x82c6be, -1.25, -0.67, 0.18, 0.326, 0.075, 0.29)
  put('post', 0xf4899b, -1.25, -0.81, 0.18, 0.31, 0.09, 0.28)
  for (const side of [-1, 1]) {
    put('puff', navy, -1.25 + side * 0.115, 0.01, 0.43, 0.045, 0.058, 0.045)
    put('puff', 0xffffff, -1.265 + side * 0.115, 0.03, 0.47, 0.017, 0.017, 0.017)
    put('puff', berry, -1.25 + side * 0.194, -0.08, 0.38, 0.058, 0.035, 0.045)
  }
  put('puff', navy, -1.25, -0.12, 0.436, 0.078, 0.07, 0.04)
  put('puff', gold, -1.25, -0.072, 0.459, 0.087, 0.057, 0.04)
}

// Source meshes are immutable. Clones share their geometry and PBR materials.
// Each two-unit-high group corresponds to one accessible target in the lesson.
export function workshopProps(id: string, level: string) {
  const kit = studio(level !== 'low', level === 'low')
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    models = new Map<string, T.Group>()
  let closed = false
  const pending = Promise.all(
    casts[id]
      .split(' ')
      .filter(Boolean)
      .map(async (key) => {
        const url = urls['../../art/workshop/web/' + key + '.web.glb']
        if (!url) throw new Error('Нет модели ' + key)
        const { scene } = await loader.loadAsync(url)
        if (closed) {
          disposeModel(scene)
          return
        }
        const bounds = new T.Box3().setFromObject(scene),
          size = bounds.getSize(new T.Vector3())
        const model = new T.Group()
        scene.position.sub(bounds.getCenter(new T.Vector3()))
        model.scale.setScalar(1.83 / Math.max(size.x, size.y))
        model.add(scene)
        models.set(key, model)
      }),
  )
  function build(key: string) {
    const root = new T.Group(),
      piece = new T.Group()
    root.add(piece)
    const b = kit.batch(piece),
      { put } = b
    const [name, a, c, d, e] = key.split(':')
    let ratio = 1
    function add(item: string, x = 0, y = 0, z = 0, s = 1) {
      const source = models.get(item)
      if (!source) throw new Error('Нет предмета ' + item)
      const clone = source.clone()
      clone.scale.multiplyScalar(s)
      clone.position.set(x, y, z)
      piece.add(clone)
      return clone
    }
    let tick: ((t: number, age: number) => void) | undefined
    let spread: ((ratio: number) => void) | undefined
    if (name === 'tracks') {
      ratio = 2.45
      footprints(b, a, +c, +d, e === '1')
      add('dino', -1.935, 0.61, 0.34, 0.41).rotation.z = -0.22
    } else if (name === 'road') {
      ratio = 2.37
      road(b, a)
      if (c) {
        const vehicle = add(c, 0, 0.02, 1.38, 0.89)
        tick = (t, age) => {
          vehicle.position.x = -1.49 + 1.83 * (1 - Math.pow(1 - Math.min(1, age / 1.24), 3))
          vehicle.position.y =
            a === 'sea' ? 0.09 * Math.sin(t * 3.2) : a === 'sky' ? 0.28 * Math.sin(age * 2.2) : -0.06
          vehicle.rotation.z = a === 'sea' ? 0.075 * Math.cos(t * 3.2) : 0
        }
      }
    } else if (name === 'tree' || seasons.includes(name)) {
      ratio = name === 'tree' ? 2.35 : 2.32
      grove(b, name === 'tree' ? a : name, c === '1')
    } else if (name === 'ring' || positions.includes(name)) {
      const full = name === 'ring',
        position = full ? a : name
      ratio = full ? 2.08 : position === 'between' ? 1.96 : 1
      const y = position === 'above' ? 1 : position === 'below' ? -1 : 0
      const both = position === 'between',
        guide = c === '1'
      const fish = add('fish', 0, y * 0.624, 0.15, y ? 0.496 : both ? 0.6 : 0.68)
      const radius = y ? 0.486 : both ? 0.52 : 0.819
      for (const x of both ? [-1.24, 1.24] : [0]) {
        put('ring', full ? 0xffc444 : 0x17958f, x, -y * 0.389, 0, radius, radius, 1.39, 0, 0.12)
        for (const i of [-1, 1])
          put('puff', berry, x + radius * i, -y * 0.389, -i * 0.06, 0.092, 0.102, 0.092)
      }
      if (guide)
        for (let i = -6; i <= 6; i++) {
          if (y) put('puff', 0xffffff, i * 0.24, 0.201 * y, 0.38, 0.077, 0.023, 0.025)
          else if (both)
            for (const side of [-1, 1])
              put('puff', 0xffffff, side * 0.637, i * 0.133, 0.38, 0.021, 0.045, 0.03)
          else if (Math.abs(i) > 3) put('puff', 0xffffff, i * 0.159, 0, 0.38, 0.047, 0.04, 0.03)
        }
      if (full)
        tick = (t) => {
          fish.position.x = Math.sin(t * 1.5) * 0.062
          fish.rotation.y = 0.15 * Math.cos(t * 2.1)
          fish.position.y = y * 0.624 + 0.026 * Math.cos(t * 1.7)
        }
    } else if (name === 'goods') {
      ratio = 4.5
      const left = add(a, -2.25, 0, 0, 0.98)
      const right = add(c, 2.25, 0, 0, 0.98)
      spread = (ratio) => {
        left.position.x = -ratio * 0.5
        right.position.x = ratio * 0.5
      }
      const bear = add('bear')
      tick = (t) => {
        bear.rotation.z = 0.05 * Math.sin(t * 2)
      }
    } else if (name === 'bip') {
      const sign = ['quiet', 'help', 'drink'].includes(a)
      ratio = sign ? 1.65 : 1.22
      const robot = add(sign ? 'asking' : a, sign ? -0.56 : 0, 0, 0, 1.11)
      if (sign) add(a, 1.03, 0.12, 0.22, 0.584)
      tick = (t) => {
        robot.position.y = 0.053 * Math.cos(t * 2)
        robot.rotation.z = (a === 'sad' ? 0.14 : 0) + 0.033 * Math.sin(t * 1.7)
      }
    } else if (name === 'dress') {
      ratio = 1.44
      const rabbit = add('rabbit' + a, -0.16, -0.012, 0, 1.05)
      if (a === '0' || a === '1') {
        for (const i of [-1, 0, 1])
          put('puff', 0xb8dded, 0.935 + i * 0.22, 0.7, 0.25, 0.26, 0.245 - 0.08 * Math.abs(i), 0.25)
        for (let i = 0; i < 6; i++)
          put(
            'puff',
            0x278ac4,
            0.685 + (i % 3) * 0.22,
            0.28 - 0.29 * Math.floor(i / 3),
            0.13,
            0.041,
            0.109,
            0.056,
            -0.27,
          )
      }
      tick = (t) => {
        rabbit.rotation.y = 0.13 * Math.sin(t * 1.33)
      }
    } else if (name === 'animal') {
      if (c) {
        add(c, 0, -0.14, 0, 0.88)
        add(a, 0, c === 'pond' ? 0.125 : 0.013, 0.78, 0.56)
      } else add(a, 0, 0, 0, d === 'waiting' ? 0.71 : 1)
    } else if (name === 'easel') {
      ratio = 1.8
      easel(b, a, c === '1')
    } else if (name === 'paint' || Object.hasOwn(colors, name)) {
      const color = colors[a || name]
      put('puff', a === 'blank' ? 0x91a6b5 : cream, 0, -0.025, -0.16, 0.95, 0.91, 0.26)
      put('puff', color, 0, 0.025, 0.03, 0.825, 0.795, 0.42)
      if (a !== 'blank') put('puff', 0xffffff, -0.32, 0.44, 0.36, 0.179, 0.066, 0.046, 0.51)
    } else if (['sameSize', 'sameCount', 'left', 'right'].includes(name)) {
      if (name.startsWith('same')) {
        for (const i of [-1, 1]) put('block', teal, 0, i * 0.25, 0, 0.73, 0.135, 0.145)
      } else {
        const side = name === 'left' ? -1 : 1,
          blue = side < 0 ? 0x2475b5 : 0xad4a26
        put('block', blue, -0.154 * side, 0, 0, 0.662, 0.163, 0.156)
        for (const i of [-1, 1])
          put('block', blue, side * 0.409, i * 0.278, 0, 0.477, 0.17, 0.16, -i * side * 0.8)
      }
    } else {
      const toy = add(name)
      if (a === 'launch') {
        put('peak', 0xff7a1c, 0, -0.863, -0.17, 0.17, 0.35, 0.17, Math.PI)
        tick = (t) => {
          piece.position.y = 0.206 + 0.075 * Math.sin(t * 3.1)
          toy.rotation.z = 0.036 * Math.cos(t * 2)
        }
      }
    }
    const release = b.finish()
    piece.traverse((obj) => {
      obj.castShadow = false
      obj.receiveShadow = false
    })
    return { root, piece, ratio, tick, spread, release }
  }
  return {
    pending,
    build,
    dispose() {
      closed = true
      for (const group of models.values()) disposeModel(group)
      models.clear()
      kit.dispose()
    },
  }
}
