import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

export function offline(): Plugin {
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
        notices.map((name) => name + '\n' + readFileSync('docs/licenses/' + name, 'utf8')).join('\n\n')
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
          .map((x) => '/' + x),
      ]
      const worker = readFileSync('packages/offline/worker.js', 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source:
          'const version="moy-mir-' + randomUUID() + '", urls=' + JSON.stringify(urls) + ';\n' + worker,
      })
    },
  }
}
