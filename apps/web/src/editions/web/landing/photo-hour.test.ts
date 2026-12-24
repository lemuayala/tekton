import { describe, expect, it } from 'vitest'
import { photoHour } from './photo-hour'

describe('photoHour', () => {
  it('en diciembre da la hora de la foto, y en invierno se adelanta', () => {
    expect(photoHour(new Date(2026, 11, 23))).toBe(19 * 60 + 48)
    expect(photoHour(new Date(2026, 5, 21))).toBeLessThan(18 * 60 + 12)
    expect(photoHour(new Date(2026, 5, 21))).toBeGreaterThan(17 * 60 + 24)
  })
})
