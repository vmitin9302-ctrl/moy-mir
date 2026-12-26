import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }, (err, out) =>
      err ? reject(err) : resolve(out),
    ),
  )
}
export function validPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128 && !!value.trim()
}
export async function encode(password: string) {
  const salt = randomBytes(16)
  return ['scrypt-v1', salt.toString('hex'), (await derive(password, salt)).toString('hex')].join('$')
}
export async function matches(password: string, encoded: string | null) {
  const [, salt, expected] = (encoded ?? '').split('$')
  const key = await derive(password, salt ? Buffer.from(salt, 'hex') : Buffer.alloc(16))
  return !!expected && timingSafeEqual(key, Buffer.from(expected, 'hex'))
}
