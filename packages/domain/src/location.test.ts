import { describe, expect, it } from 'vitest'
import { parseLocation } from './location'

const expected = { lat: -24.1858, lng: -65.2995 }

describe('parseLocation', () => {
  it.each([
    '-24.1858, -65.2995',
    '-24.1858 -65.2995',
    'https://www.google.com/maps/@-24.1858,-65.2995,17z',
    'https://www.google.com/maps/place/X/@-24.9,-65.9,17z/data=!3m1!4b1!4m6!3d-24.1858!4d-65.2995',
    'https://maps.google.com/?q=-24.1858%2C-65.2995',
    'https://www.openstreetmap.org/#map=17/-24.1858/-65.2995',
  ])('entiende %s', (text) => {
    expect(parseLocation(text)).toEqual(expected)
  })

  it.each(['', 'mi casa', 'https://maps.app.goo.gl/abc123', '-124.5, 20'])('rechaza "%s"', (text) => {
    expect(parseLocation(text)).toBeNull()
  })
})
