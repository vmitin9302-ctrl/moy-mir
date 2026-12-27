import type { Role } from './index.ts'

export type Contact = { child: number; id: number; role: Role; unread: number }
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
  more: boolean
  peer?: number
  unread: number
  byChild: Record<number, number>
  contacts: Contact[]
  messages: Message[]
  notifications: Notice[]
}
export type DialogPage = {
  kind: 'page'
  child: number
  peer?: number
  before?: number
  query?: string
  unreadOnly?: boolean
}
export type MessageAction =
  | DialogPage
  | { kind: 'readAll'; child: number }
  | { kind: 'send'; child: number; to: number; body: string; requestId?: string }
  | { kind: 'read'; child: number; ids: string[] }
