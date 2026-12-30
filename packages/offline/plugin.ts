import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// A redeploy of the same code should preserve a family's downloaded library.
// Include unversioned public files and the shell as well as hashed asset URLs.
export function cacheVersion(
  urls: string[],
  worker: string,
  shell: string | Uint8Array,
  publicFiles: Uint8Array[],
) {
  const hash = createHash('sha256').update(JSON.stringify(urls)).update(worker).update(shell)
  for (const data of publicFiles) hash.update(String(data.byteLength) + ':').update(data)
  return hash.digest('hex').slice(0, 32)
}

export function offline(family = false): Plugin {
  return {
    name: 'lesson-cache',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const notices = [
        'react.txt',
        'react-dom.txt',
        'scheduler.txt',
        'three.txt',
        'lucide-react.txt',
        'qrcode.react.txt',
        'qrcodegen.txt',
        'fontsource-variable-nunito.txt',
        'meshoptimizer.md',
      ]
      const credits =
        readFileSync('THIRD_PARTY_NOTICES.md', 'utf8') +
        '\n\n' +
        notices
          .map((name) => name + '\n' + readFileSync('docs/licenses/' + name, 'utf8'))
          .join('\n\n')
      this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: credits })
      const urls = [
        '/',
        '/mark.svg',
        '/manifest.webmanifest',
        '/apple-touch-icon.png',
        '/icon-192.png',
        '/icon-512.png',
        '/meadow.svg',
        ...Object.keys(bundle)
          .filter((x) => x.startsWith('assets/'))
          .sort()
          .map((x) => '/' + x),
      ]
      const worker = readFileSync('packages/offline/worker.js', 'utf8')
      const html = bundle['index.html']
      const shell = family ? 'apps/family/index.html' : 'apps/web/index.html'
      const files = urls
        .filter((path) => path !== '/' && !path.startsWith('/assets/'))
        .map((path) => {
          let data = readFileSync('apps/web/public' + path)
          if (family) {
            if (path === '/manifest.webmanifest') {
              const base = JSON.parse(data.toString())
              data = Buffer.from(
                JSON.stringify({
                  ...base,
                  name: 'Мой мир дома',
                  short_name: 'Мой мир дома',
                  description: 'Мультуроки, игры и прописи для первого класса',
                  id: '/family',
                }),
              )
            }
            this.emitFile({ type: 'asset', fileName: path.slice(1), source: data })
          }
          return data
        })
      const version = cacheVersion(
        urls,
        worker,
        html?.type === 'asset' ? html.source : readFileSync(shell),
        files,
      )
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source:
          'const version="' +
          (family ? 'moy-family-' : 'moy-mir-') +
          version +
          '", urls=' +
          JSON.stringify(urls) +
          ';\n' +
          worker,
      })
    },
  }
}
