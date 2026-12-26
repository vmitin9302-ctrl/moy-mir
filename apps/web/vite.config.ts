import { defineConfig } from 'vite'
import { demo } from '../api/demo.ts'
import { offline } from '../../packages/offline/plugin.ts'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
function middleware() {
  const dir = resolve(process.cwd(), '.local')
  mkdirSync(dir, { recursive: true })
  return demo(resolve(dir, 'journal.sqlite'))
}
export default defineConfig({
  server: {
    host: '127.0.0.1',
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] },
  },
  plugins: [
    offline(),
    {
      name: 'local-demo',
      configureServer(server) {
        server.middlewares.use(middleware())
      },
      configurePreviewServer(server) {
        server.middlewares.use(middleware())
      },
    },
  ],
})
