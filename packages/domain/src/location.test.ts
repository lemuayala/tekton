import { describe, expect, it } from 'vitest'
import { parseLocation } from './location'

const expected = { lat: -34.6037, lng: -58.3816 }

describe('parseLocation', () => {
  it.each([
    '-34.6037, -58.3816',
    '-34.6037 -58.3816',
    'https://www.google.com/maps/@-34.6037,-58.3816,17z',
    'https://www.google.com/maps/place/X/@-34.9,-58.9,17z/data=!3m1!4b1!4m6!3d-34.6037!4d-58.3816',
    'https://maps.google.com/?q=-34.6037%2C-58.3816',
    'https://www.openstreetmap.org/#map=17/-34.6037/-58.3816',
  ])('entiende %s', (text) => {
    expect(parseLocation(text)).toEqual(expected)
  })

  it.each(['', 'mi casa', 'https://maps.app.goo.gl/abc123', '-124.5, 20'])('rechaza "%s"', (text) => {
    expect(parseLocation(text)).toBeNull()
  })
})
