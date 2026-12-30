// Package the standalone family player without the server or any user files.
import assert from 'node:assert/strict'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'

const dist = resolve('apps/family/dist')
const runtime = process.env.MM_FAMILY_WINDOWS_RUNTIME
const page = readFileSync(join(dist, 'index.html'), 'utf8')
assert(page.includes('name="mm-family"'))
const base = resolve('.local')
mkdirSync(base, { recursive: true })
const root = mkdtempSync(join(base, 'family-'))
const app = runtime ? join(root, 'app') : root
const site = join(app, 'site')
mkdirSync(join(site, 'assets'), { recursive: true })
const files = [
  'index.html',
  'licenses.txt',
  'manifest.webmanifest',
  'mark.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'meadow.svg',
  'sw.js',
  ...readdirSync(join(dist, 'assets')).map((name) => 'assets/' + name),
]
for (const file of files) {
  assert.match(
    file,
    /^(assets\/)?[a-zA-Z0-9_.-]+\.(html|webmanifest|txt|js|css|svg|png|webp|woff2?|bin)$/,
  )
  copyFileSync(join(dist, file), join(site, file))
}
copyFileSync('tools/ops/training-host.mjs', join(app, 'start.mjs'))
copyFileSync('docs/writing.pdf', join(root, 'Прописи с Лучиком.pdf'))
copyFileSync('docs/duet-scenes.jpg', join(root, 'Выбери мультурок.jpg'))
if (runtime) {
  mkdirSync(join(root, 'runtime'))
  for (const name of ['node.exe', 'LICENSE'])
    copyFileSync(join(runtime, name), join(root, 'runtime', name))
  writeFileSync(
    join(root, 'Мой мир дома.cmd'),
    [
      '@echo off',
      'setlocal',
      'cd /d "%~dp0"',
      '"runtime\\node.exe" "app\\start.mjs" --open',
      'if errorlevel 1 pause',
      '',
    ].join('\r\n'),
  )
}
writeFileSync(
  join(root, 'Прочитайте.txt'),
  '\ufeff' +
    [
      'Мой мир дома · Первый класс',
      '',
      runtime
        ? 'Распакуйте архив целиком. Запустите «Мой мир дома.cmd». Приложение откроется в браузере.'
        : 'Распакуйте архив. В этой папке выполните node start.mjs с Node.js 26. Откройте приложение в браузере.',
      'Адрес на этом компьютере http://127.0.0.1:4186/. Для выхода закройте окно запуска.',
      '',
      'Нажмите «Начать вместе». Герои дважды попросят помочь. Можно ответить словом, жестом или касанием. Время для ответа не ограничено.',
      'В разделе «Родителям» настройте голос и движение, выберите число картинок и посмотрите, какие мультуроки уже пройдены. «Мультики» открывают все истории, в том числе для повтора.',
      'Можно распечатать лист с названиями историй и тетрадь. В «Прописях» повторите движение сначала в воздухе, затем на бумаге.',
      'Это пробное приложение для совместных занятий. Часть уроков проходит проверку. Учётная запись не нужна. На одном устройстве настройки и список занятий общие. Они сохраняются в этом браузере.',
      '',
      'Лицензии находятся в ' +
        (runtime ? 'runtime/LICENSE и app/site/licenses.txt.' : 'site/licenses.txt.'),
      'https://github.com/vmitin9302-ctrl/moy-mir',
    ].join('\r\n'),
)
console.log(root)
