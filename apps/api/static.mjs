import { createServer } from 'node:http'
import { createReadStream, readdirSync, statSync, readFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { timingSafeEqual } from 'node:crypto'

const mime = {
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
  '.html': 'text/html; charset=utf-8',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.jpg': 'image/jpeg',
}
function matchToken(header, secret) {
  if (!secret || secret.length < 32 || typeof header !== 'string') return false
  const a = Buffer.from(header),
    b = Buffer.from('Bearer ' + secret)
  return a.length === b.length && timingSafeEqual(a, b)
}
export function createSchoolHost(pool, handle, root = 'apps/web/dist') {
  const origin = process.env.MM_ORIGIN
  if (origin && (!origin.startsWith('https://') || new URL(origin).origin !== origin))
    throw Error('MM_ORIGIN должен быть точным адресом HTTPS без пути')
  const assets = new Map()
  for (const name of [
    'index.html',
    'licenses.txt',
    'mark.svg',
    'meadow.svg',
    'manifest.webmanifest',
    'push.js',
    'sw.js',
    'icon-192.png',
    'icon-512.png',
    'apple-touch-icon.png',
    ...readdirSync(resolve(root, 'assets')).map((s) => 'assets/' + s),
  ]) {
    if (!mime[extname(name)]) continue
    const path = resolve(root, name)
    const file = statSync(path, { throwIfNoEntry: false })
    if (!file?.isFile()) continue
    assets.set('/' + name, { path, length: file.size, type: mime[extname(name)] })
  }
  if (!assets.has('/index.html')) throw Error('Сначала выполните pnpm build')
  // The school worker only controls /school. A start at / would depend on
  // a network redirect before the worker can serve the login page offline.
  const manifest = Buffer.from(
    JSON.stringify({
      ...JSON.parse(readFileSync(resolve(root, 'manifest.webmanifest'), 'utf8')),
      start_url: '/school',
    }),
  )
  const stats = { requests: 0, errors: 0, slow: 0 }
  return createServer(
    { requestTimeout: 30000, headersTimeout: 10000, keepAliveTimeout: 5000 },
    async (req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader('Permissions-Policy', 'microphone=(self), camera=(self), geolocation=(), payment=()')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      )
      const start = performance.now()
      res.once('finish', () => {
        stats.requests++
        if (res.statusCode >= 500) stats.errors++
        if (performance.now() - start > 2000) stats.slow++
      })
      const end = (status = 404, body = '') => res.writeHead(status).end(body)
      try {
        const path = req.url.split('?')[0]
        const read = ['GET', 'HEAD'].includes(req.method)
        if (read && path === '/healthz') return end(200, 'ok')
        if (read && path === '/readyz') {
          await pool.query('SELECT 1')
          return end(200, 'ready')
        }
        if (
          origin
            ? req.headers.host !== new URL(origin).host
            : !/^((127\.0\.0\.1|localhost)(:\d{1,5})?)$/i.test(req.headers.host || '')
        )
          return end(403)
        if (read && path === '/metrics') {
          if (!matchToken(req.headers.authorization, process.env.MM_MONITOR_TOKEN)) return end()
          res.setHeader('Content-Type', 'text/plain; version=0.0.4')
          return end(
            200,
            Object.entries({
              ...stats,
              db_waiting: pool.waitingCount,
              db_connected: pool.totalCount,
              uptime_seconds: Math.floor(process.uptime()),
            })
              .map(([k, v]) => 'mm_' + k + ' ' + v + '\n')
              .join(''),
          )
        }
        if (path === '/' || path.startsWith('/api/')) return await handle(req, res, () => end())
        if (!read) return end(405)
        if (path === '/manifest.webmanifest') {
          res.writeHead(200, {
            'Cache-Control': 'no-cache',
            'Content-Type': mime['.webmanifest'],
            'Content-Length': manifest.length,
          })
          return res.end(req.method === 'HEAD' ? undefined : manifest)
        }
        if (path === '/index.html') {
          res.setHeader('Location', '/school')
          return end(302)
        }
        const file = assets.get(path === '/school' ? '/index.html' : path)
        if (!file) return end()
        if (path.startsWith('/assets/'))
          res.setHeader('Cache-Control', 'public,max-age=31536000,immutable')
        else if (path !== '/school') res.setHeader('Cache-Control', 'no-cache')
        res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': file.length })
        if (req.method === 'HEAD') return res.end()
        const stream = createReadStream(file.path)
        stream.on('error', () => res.destroy())
        res.on('close', () => stream.destroy())
        stream.pipe(res)
      } catch {
        if (res.headersSent) res.destroy()
        else end(503)
      }
    },
  )
}
