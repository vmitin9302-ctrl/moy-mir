import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TOTP, Secret } from 'otpauth'
import { localDir } from '../../packages/database/connect.ts'
import type { PoolClient } from 'pg'
import type { Identity } from './diary.ts'

export type Account = Identity & {
  totp_secret: string | null
  totp_last: number | null
  invite_hash: string | null
  temporary_until?: Date | null
}
type Ticket = {
  account: number
  credential: string
  activate: boolean
  replacement?: string
  password?: string
  expires: number
  attempts: number
  secret?: string
}
const pending = new Map<string, Ticket>()
function key() {
  const raw = readFileSync(join(localDir(), 'mfa.key'))
  if (raw.length !== 32) throw Error('Неверный ключ второго фактора')
  return raw
}
function encrypt(account: number, value: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(String(account)))
  return Buffer.concat([iv, cipher.update(value, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString(
    'base64',
  )
}
function decrypt(account: number, value: string) {
  const data = Buffer.from(value, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key(), data.subarray(0, 12))
  cipher.setAAD(Buffer.from(String(account)))
  cipher.setAuthTag(data.subarray(-16))
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString('utf8')
}
const factor = (login: string, secret: string) =>
  new TOTP({ issuer: 'Мой мир', label: login, secret: Secret.fromBase32(secret), period: 30, digits: 6 })
export function mandatory(user: Account) {
  return user.role === 'admin' || user.role === 'director'
}
export function challenge(user: Account, password?: string, replacement?: string) {
  const now = Date.now()
  for (const [k, v] of pending) if (v.expires <= now || v.account === user.id) pending.delete(k)
  if (pending.size >= 500) return { status: 429 }
  const ticket = randomBytes(32).toString('base64url')
  const secret = user.totp_secret ? undefined : new Secret({ size: 20 }).base32
  const activate = !!password
  pending.set(ticket, {
    account: user.id,
    expires: now + 300000,
    attempts: 0,
    activate,
    replacement,
    password,
    secret,
    credential: activate ? user.invite_hash! : user.password_hash!,
  })
  setTimeout(() => pending.delete(ticket), 300000).unref()
  return {
    status: 202,
    value: { ticket, secret, uri: secret ? factor(user.login, secret).toString() : undefined },
  }
}
export function getTicket(id: unknown) {
  if (typeof id !== 'string') return
  const t = pending.get(id)
  if (!t || t.expires <= Date.now() || t.attempts >= 5) {
    pending.delete(id)
    return
  }
  return t
}
export async function verify(c: PoolClient, user: Account, code: unknown, secret?: string) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code) || (!secret && !user.totp_secret)) return false
  const totp = factor(user.login, secret ?? decrypt(user.id, user.totp_secret!))
  const timestamp = Date.now()
  const delta = totp.validate({ token: code, timestamp, window: 1 })
  if (delta === null) return false
  const counter = totp.counter({ timestamp }) + delta
  if (user.totp_last !== null && counter <= user.totp_last) return false
  const encrypted = secret ? encrypt(user.id, secret) : user.totp_secret
  await c.query('UPDATE accounts SET totp_secret=$1,totp_last=$2 WHERE id=$3', [
    encrypted,
    counter,
    user.id,
  ])
  user.totp_secret = encrypted
  return true
}
export async function complete(c: PoolClient, user: Account, id: string, code: unknown) {
  const t = getTicket(id)
  if (
    !t ||
    t.account !== user.id ||
    !!(t.replacement && (!user.temporary_until || user.temporary_until.getTime() <= Date.now())) ||
    t.credential !== (t.activate ? user.invite_hash : user.password_hash)
  )
    return false
  t.attempts++
  if (t.secret && user.totp_secret) return false
  if (!(await verify(c, user, code, t.secret))) return false
  pending.delete(id)
  if (t.activate) {
    await c.query(
      'UPDATE accounts SET password_hash=$1,invite_hash=NULL,invite_until=NULL WHERE id=$2',
      [t.password, user.id],
    )
  }
  if (t.replacement) {
    await c.query('UPDATE accounts SET password_hash=$1,temporary_until=NULL WHERE id=$2', [
      t.replacement,
      user.id,
    ])
    await c.query("INSERT INTO audit(account,event) VALUES($1,'password')", [user.id])
  }
  if (t.activate || t.secret || t.replacement)
    await c.query('DELETE FROM sessions WHERE account=$1', [user.id])
  return true
}
