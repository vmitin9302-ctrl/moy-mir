import { generateVAPIDKeys } from 'web-push'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { localDir } from '../../packages/database/connect.ts'
mkdirSync(localDir(), { recursive: true })
try {
  writeFileSync(
    join(localDir(), 'push.json'),
    JSON.stringify({
      subject: process.env.MM_PUSH_SUBJECT || 'https://github.com/vmitin9302-ctrl/moy-mir',
      ...generateVAPIDKeys(),
    }),
    { flag: 'wx', mode: 0o600 },
  )
  console.log('Ключи Web Push сохранены локально. Перезапустите школьный сервер.')
} catch (e) {
  if (e.code !== 'EEXIST') throw e
  console.log('Уже есть ключи Web Push. Они сохранены без изменений.')
}
