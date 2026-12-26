// Produce a self-contained practice build. Never include .local, the DB or permissions.
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const dir = resolve('.local')
mkdirSync(dir, { recursive: true })
const root = mkdtempSync(join(dir, 'training-'))
const site = join(root, 'site')
mkdirSync(join(site, 'assets'), { recursive: true })
for (const file of [
  'manifest.webmanifest',
  'licenses.txt',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'mark.svg',
  'meadow.svg',
  'sw.js',
  ...readdirSync('apps/web/dist/assets').map((f) => 'assets/' + f),
]) {
  assert.match(
    file,
    /^(assets\/)?[a-zA-Z0-9_.-]+\.(webmanifest|txt|js|css|svg|png|webp|woff2?|glb|wasm|bin)$/,
  )
  copyFileSync(join('apps/web/dist', file), join(site, file))
}
const page = readFileSync('apps/web/dist/index.html', 'utf8').replace(
  '<head>',
  '<head><meta name="mm-practice" content="1">',
)
assert(page.includes('mm-practice'))
writeFileSync(join(site, 'index.html'), page)
copyFileSync('tools/ops/training-host.mjs', join(root, 'start.mjs'))
writeFileSync(
  join(root, 'README.txt'),
  [
    'Мой мир  ·  Тренировочное приложение',
    '',
    '1. Нужен Node.js 26.15. Распакуйте архив в отдельную папку.',
    '2. В терминале из этой папки запустите node start.mjs',
    '3. Откройте http://127.0.0.1:4180/ в браузере. Для остановки нажмите Ctrl+C в терминале.',
    '',
    'Не открывайте index.html как файл. Школьный вход требует отдельной установки сервера.',
    'Дневник тренировки сохраняется в этом браузере. Используйте только вымышленные сведения.',
    'Чтобы сбросить данные, очистите данные сайта 127.0.0.1:4180 в браузере.',
    'Новые уроки остаются черновиками до педагогической экспертизы.',
    'Исходные тексты и документация https://github.com/vmitin9302-ctrl/moy-mir',
  ].join('\r\n'),
)
console.log(root)
