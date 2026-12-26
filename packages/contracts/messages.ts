import type { Role } from './index.ts'

export type Contact = { child: number; id: number; role: Role }
export type Message = {
  id: number
  child: number
  peer: number
  mine: boolean
  read: boolean
  body: string
  created: number
}
export type Notice = {
  id: string
  child: number
  title: string
  detail: string
  read: boolean
  created: number
}
export type Inbox = {
  unread: number
  byChild: Record<number, number>
  contacts: Contact[]
  messages: Message[]
  notifications: Notice[]
}
export type MessageAction =
  | { kind: 'send'; child: number; to: number; body: string }
  | { kind: 'read'; child: number; ids: string[] }
