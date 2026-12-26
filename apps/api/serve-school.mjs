import { preview } from 'vite'
process.env.MM_SCHOOL = '1'
const server = await preview({
  root: 'apps/web',
  preview: { host: '127.0.0.1', port: process.env.MM_TEST_DIR ? 5187 : 4174, strictPort: true },
})
server.printUrls()
console.log(
  'Вымышленные профили и локальные ключи находятся в .local/school-keys.json. Не публикуйте их.',
)
