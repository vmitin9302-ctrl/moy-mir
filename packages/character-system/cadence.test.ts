import { expect, it } from 'vitest'
import { cadence } from './cadence'

for (const refresh of [60, 75, 90, 120, 144, 165])
  for (const target of [30, 60] as const) {
    it('Удерживает ' + target + ' кадров/с при частоте экрана ' + refresh + ' Гц', () => {
      const due = cadence(target)
      const samples = Array.from({ length: refresh * 10 }, (_, i) => (i * 1000) / refresh)
      expect(Math.abs(samples.filter(due).length - target * 10)).toBeLessThanOrEqual(1)
      expect(due(61000)).toBe(true)
      expect(due(61002)).toBe(false)
    })
  }
