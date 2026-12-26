// Carry the fractional refresh period forward. On a 144 Hz screen, starting
// the next period at each accepted frame would lock a 60 fps target to 48.
export function cadence(limit: 30 | 60) {
  const period = 1000 / limit
  let due = 0
  return (now: number) => {
    if (now + 0.6 < due) return false
    due = (now - due > period ? now : due) + period
    return true
  }
}
