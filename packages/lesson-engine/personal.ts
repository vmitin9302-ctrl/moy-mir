import { createContext } from 'react'

export type PersonalCard = {
  id: number
  version: number
  phrase: string
  photo: string | null
  pcm: string | null
}
export const PersonalCards = createContext<PersonalCard[]>([])
// The loaded classroom pack owns its selections. On leaving the lesson, the
// array and its private selection can both be collected. No browser persistence.
export const packagedSets = new WeakMap<PersonalCard[], string[][]>()
export const demoSets = new Map<string, string[][]>()
export const photoUrl = (jpg: string) => 'data:image/jpeg;base64,' + jpg

export function base64(data: Uint8Array) {
  let s = ''
  for (let i = 0; i < data.length; i += 8192)
    s += String.fromCharCode(...data.subarray(i, i + 8192))
  return btoa(s)
}
// Signed 16-bit, mono, little-endian. Keep only the samples in storage.
export function wave(pcm: string) {
  const samples = Uint8Array.from(atob(pcm), (c) => c.charCodeAt(0))
  const bytes = new Uint8Array(44 + samples.length)
  const view = new DataView(bytes.buffer)
  const put = (offset: number, text: string) => bytes.set(new TextEncoder().encode(text), offset)
  put(0, 'RIFF')
  view.setUint32(4, 36 + samples.length, true)
  put(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true)
  view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  put(36, 'data')
  view.setUint32(40, samples.length, true)
  bytes.set(samples, 44)
  return 'data:audio/wav;base64,' + base64(bytes)
}
