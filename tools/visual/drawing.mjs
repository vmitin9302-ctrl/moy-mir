// Browser-side probe. Count mounted sheets, never infer GPU memory from removals.
export function observeDrawings(key) {
  const data = (window[key] = { created: 0, removed: 0 })
  const active = new Set()
  new MutationObserver(() => {
    for (const canvas of active)
      if (!canvas.isConnected) {
        active.delete(canvas)
        data.removed++
      }
    for (const canvas of document.querySelectorAll('canvas'))
      if (!active.has(canvas)) {
        active.add(canvas)
        data.created++
      }
  }).observe(document, { childList: true, subtree: true })
  const original = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
    if (kind.includes('webgl')) throw Error('Unexpected WebGL request')
    return original.call(this, kind, ...options)
  }
  const clear = CanvasRenderingContext2D.prototype.clearRect
  CanvasRenderingContext2D.prototype.clearRect = function (...args) {
    if (this.canvas.dataset.render === '2d') data.frame?.(performance.now())
    return clear.apply(this, args)
  }
}
