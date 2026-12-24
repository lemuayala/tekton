/** Un valor en cada momento de la película: `[pantalla, valor]`, en orden. */
export type Track = readonly (readonly [at: number, value: number])[]

/**
 * Pasa por todos los valores sin quiebres y sin pasarse de ninguno (interpolación monótona de Fritsch y Carlson): si la
 * cámara va de un punto a otro, nunca se va más allá y no atraviesa la pared de atrás.
 */
export function follow(track: Track): (at: number) => number {
  const n = track.length
  const at = track.map(([x]) => x)
  const value = track.map(([, y]) => y)
  const x = (i: number) => at[i] ?? 0
  const y = (i: number) => value[i] ?? 0
  const slope = (i: number) => (y(i + 1) - y(i)) / (x(i + 1) - x(i))
  const lean = at.map((_, i) => {
    if (i === 0 || i === n - 1) return 0
    const [before, after] = [slope(i - 1), slope(i)]
    if (before * after <= 0) return 0
    const [h0, h1] = [x(i) - x(i - 1), x(i + 1) - x(i)]
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / before + (h1 + 2 * h0) / after)
  })

  return (when) => {
    if (when <= x(0)) return y(0)
    if (when >= x(n - 1)) return y(n - 1)
    let i = 0
    while (when > x(i + 1)) i++
    const width = x(i + 1) - x(i)
    const t = (when - x(i)) / width
    const [t2, t3] = [t * t, t * t * t]
    return (
      (2 * t3 - 3 * t2 + 1) * y(i) +
      (t3 - 2 * t2 + t) * width * (lean[i] ?? 0) +
      (3 * t2 - 2 * t3) * y(i + 1) +
      (t3 - t2) * width * (lean[i + 1] ?? 0)
    )
  }
}

/** Cuánto se ve algo que entra y se va: 0 antes, 1 entre las dos del medio, 0 después. */
export function between(at: number, [enter, shown, leave, gone]: Window): number {
  if (at <= enter || at >= gone) return 0
  if (at < shown) return (at - enter) / (shown - enter)
  if (at > leave) return (gone - at) / (gone - leave)
  return 1
}

export type Window = readonly [enter: number, shown: number, leave: number, gone: number]
