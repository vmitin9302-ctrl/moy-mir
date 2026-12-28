import { useState } from 'react'
import { type GuideId, type GuideGesture } from './guideData'
import type { SpeechWord } from './expression'
import Players, { portrait } from './Players'
export type GuideProps = {
  id: GuideId
  gesture?: GuideGesture
  speaking?: boolean
  speechWord?: SpeechWord | null
  paused?: boolean
  still?: boolean
  gentle?: boolean
  className?: string
}
export default function Guide({
  id,
  gesture = 'idle',
  still,
  className,
  paused = false,
  gentle,
  speaking,
  speechWord,
}: GuideProps) {
  const [live, ready] = useState(false)
  return (
    <div
      className={className}
      aria-hidden="true"
      data-guide={id}
      data-live={live && !still}
      style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <div data-player={id} style={{ position: 'absolute', inset: 0 }}>
        {(!live || still) && portrait(id)}
      </div>
      <Players
        parts={[{ id, gesture, speaking }]}
        reduced={still}
        paused={paused}
        gentle={gentle}
        speechWord={speechWord}
        ready={ready}
      />
    </div>
  )
}
