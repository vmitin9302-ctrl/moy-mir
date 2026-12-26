// Render only project-owned meshes. Keep the accessible still mode independent of WebGL.
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { worlds } from '../../content/lessons/library.ts'
const server = await createServer({
  configFile: false,
  cacheDir: '.local/vite-posters',
  server: {
    hmr: false,
    watch: null,
    host: '127.0.0.1',
    port: 5216,
    strictPort: true,
    fs: { deny: ['.env*', '**/.local/**', '**/.git/**', '*.key'] },
  },
  appType: 'custom',
  plugins: [
    {
      name: 'posters',
      configureServer(server) {
        server.middlewares.use('/preview', (_, res) => {
          res.setHeader('Content-Type', 'text/html')
          res.end('<!doctype html><meta charset=utf-8><body></body>')
        })
      },
    },
  ],
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5216/preview')
  await page.evaluate(async () => {
    const T = await import('/tools/visual/posterEngine.ts')
    // Use the same resolved instance as Vite's dependency graph.
    const { teachingObject, disposeModel } = await import('/packages/character-system/dioramas.ts')
    const { lightRig } = await import('/packages/character-system/garden.ts')
    const { landscape } = await import('/packages/character-system/landscapes.ts')
    const { environments } = await import('/packages/character-system/worlds.ts')
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, alpha: true, antialias: true })
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 92)
    cam.position.z = 40
    lightRig(scene, renderer, true, 16)
    window.paint = async (key, kind) => {
      const background = kind !== 'toys',
        vertical = kind === 'portrait'
      const aspect = vertical ? 0.86 : background ? 2.25 : 1
      const h = background ? 10 : 1.2
      Object.assign(cam, {
        left: (-h * aspect) / 2,
        right: (h * aspect) / 2,
        top: h / 2,
        bottom: -h / 2,
      })
      cam.updateProjectionMatrix()
      renderer.setSize(vertical ? 602 : background ? 990 : 264, vertical ? 700 : background ? 440 : 264)
      let release
      if (background) {
        const set = landscape(scene, environments[key], aspect * h, 'high')
        set.tick(0.8)
        release = () => set.dispose()
      } else {
        const model = await teachingObject(key)
        model.rotation.set(0.074, 0.21, 0)
        scene.add(model)
        release = () => {
          scene.remove(model)
          disposeModel(model)
        }
      }
      renderer.render(scene, cam)
      const url = renderer.domElement.toDataURL('image/webp', 0.87)
      release()
      return url
    }
  })
  for (const [kind, keys] of [
    ['worlds', Object.keys(worlds)],
    ['portrait', Object.keys(worlds)],
    [
      'toys',
      readdirSync('art/workshop/web')
        .filter((key) => key.endsWith('.web.glb'))
        .map((k) => k.split('.')[0]),
    ],
  ]) {
    if (process.argv.includes('--portrait') && kind !== 'portrait') continue
    const dir = 'art/posters/' + kind
    mkdirSync(dir, { recursive: true })
    for (const key of keys) {
      const url = await page.evaluate(([k, world]) => window.paint(k, world), [key, kind])
      if (!url.startsWith('data:image/webp;base64,')) throw Error(key)
      writeFileSync(dir + '/' + key + '.webp', Buffer.from(url.split(',')[1], 'base64'))
    }
    console.log(kind, keys.length)
  }
} finally {
  await browser?.close()
  await server.close()
}
