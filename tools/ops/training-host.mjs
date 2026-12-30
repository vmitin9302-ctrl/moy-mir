// Copied into the downloadable practice build. No package manager or API required.
import { createServer } from 'node:http'
import { readdirSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { spawn } from 'node:child_process'
const root = new URL('site/', import.meta.url)
const family = readFileSync(new URL('index.html', root), 'utf8').includes('name="mm-family"')
const port = family ? 4186 : 4180
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
}
const files = new Set([
  'index.html',
  'licenses.txt',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'mark.svg',
  'meadow.svg',
  'sw.js',
  ...readdirSync(new URL('assets/', root)).map((name) => 'assets/' + name),
])
createServer((req, res) => {
  const end = (code) => res.writeHead(code).end()
  if (req.headers.host !== '127.0.0.1:' + port) return end(403)
  if (!['GET', 'HEAD'].includes(req.method)) return end(405)
  const path = req.url.split('?')[0]
  const file = path === '/' ? 'index.html' : path.slice(1)
  if (!files.has(file) || !types[extname(file)]) return end(404)
  try {
    const bytes = readFileSync(new URL(file, root))
    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'Content-Length': bytes.length,
      'Cache-Control': 'no-cache',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    })
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch {
    end(404)
  }
}).listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + port + '/'
  console.log((family ? 'Мой мир дома' : 'Мой мир') + '  ·  ' + url)
  if (family && process.platform === 'win32' && process.argv.includes('--open')) {
    const browser = spawn('explorer.exe', [url], { stdio: 'ignore', windowsHide: true })
    browser.on('error', () => console.log('Откройте в браузере ' + url))
  }
})
