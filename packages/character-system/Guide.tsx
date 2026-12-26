import { useEffect, useRef, useState } from 'react'
import { guidePics, type GuideId, type GuideGesture } from './guideData'
import type { SpeechWord } from './expression'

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

// Decorative actor: keyboard controls and speech belong to the lesson.
export default function Guide(props: GuideProps) {
  const { id, still, className } = props
  const host = useRef<HTMLDivElement>(null)
  const current = useRef(props)
  const [ready, show] = useState<GuideId>()
  useEffect(() => {
    current.current = props
  }, [props])
  useEffect(() => {
    const panel = host.current
    if (!panel || still || !window.WebGL2RenderingContext) return
    let live = true
    let stop: (() => void) | undefined
    function fallback() {
      if (!live) return
      show(undefined)
      stop?.()
      stop = undefined
    }
    import('./guideStage')
      .then(({ mountGuide }) => {
        if (live)
          stop = mountGuide(
            panel,
            id,
            () => current.current,
            () => {
              if (live) show(id)
            },
            fallback,
          )
      })
      .catch(fallback)
    return () => {
      live = false
      stop?.()
      show(undefined)
    }
  }, [id, still])
  return (
    <div
      className={className}
      aria-hidden="true"
      data-guide={id}
      data-live={!still && ready === id}
      style={{ position: 'relative', width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <div
        ref={host}
        style={{
          position: 'absolute',
          inset: 0,
          visibility: still || ready !== id ? 'hidden' : 'visible',
        }}
      />
      {(still || ready !== id) && (
        <img
          src={guidePics[id]}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      )}
    </div>
  )
}
