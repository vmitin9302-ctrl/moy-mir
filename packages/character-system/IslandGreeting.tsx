import { useRef, useEffect } from 'react'
import type { WorldId } from '../../content/lessons/library'
import { isletPic } from './worlds'
import './islet.css'

export default function IslandGreeting({
  world,
  animate,
  goodbye = false,
}: {
  world: WorldId
  animate: boolean
  goodbye?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!animate) return
    const host = ref.current!
    let disposed = false,
      cancel: (() => void) | undefined
    const restore = () => host.querySelector('canvas')?.remove()
    import('./greeting')
      .then(({ playGreeting }) => {
        if (disposed) return
        cancel = playGreeting(
          world,
          (sheet) => {
            if (!sheet.isConnected) host.append(sheet)
          },
          restore,
          goodbye,
        )
      })
      .catch(restore)
    return () => {
      disposed = true
      cancel?.()
      restore()
    }
  }, [world, animate, goodbye])
  return (
    <span ref={ref} className="islet" aria-hidden="true">
      <img src={isletPic(world)} alt="" />
    </span>
  )
}
