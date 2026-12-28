function stream(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// A painted cyclorama behind the moving set. Repaint only on resize.
// The central cone is intentionally free of stars, even on narrow screens.
export function paintCurtain(canvas: HTMLCanvasElement, width: number, height: number) {
  const ratio = Math.min(devicePixelRatio, 2, 2140 / width, 1420 / height)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const c = canvas.getContext('2d')!
  const w = (width / height) * 1000
  c.scale(canvas.width / w, canvas.height / 1000)
  const random = stream(7109)
  function ramp(g: CanvasGradient, ...colors: string[]) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function glow(x: number, y: number, r: number, color: string) {
    c.fillStyle = ramp(
      c.createRadialGradient(x, y, 0, x, y, r),
      color + 'ee',
      color + '40',
      color + '00',
    )
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function circle(x: number, y: number, r: number, col: string | CanvasGradient) {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, 815), '#131e49', '#34448a', '#7861a7', '#eb9a98')
  c.fillRect(0, 0, w, 1000)
  c.globalCompositeOperation = 'screen'
  glow(w * 0.48, 495, 720, '#704068')
  for (let j = 0; j < 115; j++) {
    const x = random() * w,
      y = random() * 803
    if (Math.abs(x - w / 2) < Math.min(w * 0.23, 305)) continue
    const s = random()
    if (s > 0.77) glow(x, y, 16 + random() * 56, '#a67d57')
    circle(x, y, 1.3 + s ** 4 * 9, s > 0.77 ? '#ffdc9e87' : '#fffff8a0')
  }
  for (const side of [-1, 1]) {
    c.save()
    c.translate(w / 2, 0)
    c.scale(side, 1)
    c.filter = 'blur(' + Math.min(48, canvas.width * 0.026) + 'px)'
    c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, 780), '#ffe9c7ac', '#ffdea31b', '#ffdbbc00')
    c.beginPath()
    c.moveTo(0.245 * w, 0)
    c.lineTo(0.33 * w, 0)
    c.lineTo(0.19 * w, 820)
    c.lineTo(-0.272 * w, 820)
    c.closePath()
    c.fill()
    c.restore()
  }
  c.globalCompositeOperation = 'source-over'
  const floor = 774
  c.fillStyle = ramp(
    c.createLinearGradient(0, floor, 0, 1000),
    '#803d51',
    '#c57757',
    '#eea966',
    '#b85742',
  )
  c.fillRect(0, floor, w, 240)
  for (let x = -13; x < 14; x++) {
    c.beginPath()
    c.moveTo(w / 2 + x * w * 0.047, floor)
    c.lineTo(w / 2 + x * w * 0.113, 1000)
    c.lineWidth = 3
    c.strokeStyle = '#4b214343'
    c.stroke()
  }
  for (const y of [790, 822, 872, 946]) {
    c.fillStyle = '#5e204641'
    c.fillRect(0, y, w, 3)
    c.fillStyle = '#ffd4884d'
    c.fillRect(0, y + 4, w, 3)
  }
  c.save()
  c.translate(w / 2, 866)
  c.scale(1, 0.231)
  glow(0, 0, w * 0.47, '#ffdf94')
  glow(0, 0, 545, '#612748')
  c.restore()

  for (const side of [-1, 1]) {
    c.save()
    if (side === 1) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    // Hanging glass stars have a bright bevel and a shadowed lower point.
    const t = Math.min(w / 1750, 1)
    for (const [u, y, r] of [
      [0.185, 287, 46],
      [0.267, 142, 29],
      [0.226, 410, 17],
    ]) {
      const x = w * (u + (side === 1 ? 0.012 : 0))
      const h = y + (side === 1 ? (r === 46 ? -49 : 44) : 0)
      c.fillStyle = '#ffdd8c94'
      c.fillRect(x - 1.4, 0, 2.8, h)
      circle(x, h - 74 * t, 5 * t, '#ffe7a4')
      glow(x, h, r * t * 2.1, '#e48b36')
      c.save()
      c.translate(x, h)
      c.rotate(r === 46 ? -0.16 : 0.21)
      c.scale(r * t, r * t)
      c.beginPath()
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5,
          s = j % 2 ? 0.54 : 1
        c.lineTo(s * Math.sin(a), -s * Math.cos(a))
      }
      c.closePath()
      c.lineJoin = 'round'
      c.lineWidth = 0.18
      c.strokeStyle = '#b06037'
      c.stroke()
      c.lineWidth = 0.12
      c.strokeStyle = '#ffe89c'
      c.stroke()
      c.fillStyle = ramp(c.createLinearGradient(0, -1, 0.21, 1), '#fffbc5', '#ffcf49', '#ff9538')
      c.fill()
      c.restore()
    }
    // Paint individual, overlapping velvet folds against a shared waist.
    for (let j = 5; j >= 0; j--) {
      const x = w * (j - 1) * 0.029
      const u = w * (j + 1) * 0.029
      c.beginPath()
      c.moveTo(x, -5)
      c.lineTo(u, -5)
      c.bezierCurveTo(u, 289, 0.64 * u, 486, 0.43 * u, 585)
      c.quadraticCurveTo(0.81 * u, 726, 0.87 * u, 919 - j * 17)
      c.quadraticCurveTo((u + x) * 0.39, 960 - j * 17, 0.87 * x, 934 - j * 17)
      c.quadraticCurveTo(0.76 * x, 721, 0.43 * x, 585)
      c.quadraticCurveTo(0.94 * x, 319, x, -5)
      c.closePath()
      const g = c.createLinearGradient(x, 0, u, (u - x) * 0.071)
      const folds = ramp(g, '#381644', '#732956', '#b9416e', '#a13263', '#4b1b50', '#36143b')
      c.fillStyle = folds
      c.fill()
      c.save()
      c.clip()
      const flounce = c.createLinearGradient(0.39 * x, 585, 0.39 * u, 585 - (u - x) * 0.042)
      c.fillStyle = ramp(flounce, '#341038', '#802759', '#aa376c', '#6b2053', '#471743')
      c.fillRect(0, 575, w * 0.19, 412)
      c.restore()
      if (j === 5) {
        c.strokeStyle = '#ffc96b'
        c.lineWidth = 8
        c.stroke()
      }
    }
    c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, 57), '#240d39ab', '#26093300')
    c.fillRect(0, 0, w / 2, 57)
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      c.moveTo(-4, 564 + j * 10)
      c.quadraticCurveTo(w * 0.041, 585 + j * 10, w * 0.077, 565 + j * 10)
      c.lineWidth = 11
      c.strokeStyle = j === 1 ? '#ffe49c' : '#cf7637'
      c.stroke()
    }
    c.restore()
  }
}
