/** Cuánto cambia como mínimo el brillo de una punta a la otra de la imagen, de 0 a 255, si hay una casa dibujada. */
const CONTRAST = 24
const SIDE = 32

/**
 * Si en la mitad de abajo se ve algo más que cielo. Compara de costado: el cielo cambia de arriba a abajo, pero a la misma
 * altura es parejo. `pixels` es una imagen cuadrada de `side` por lado, en RGBA.
 */
export function showsMoreThanSky(pixels: ArrayLike<number>, side: number): boolean {
  let rows = 0
  for (let y = side / 2; y < side; y++) {
    let [low, high] = [255, 0]
    for (let x = 0; x < side; x++) {
      const i = (y * side + x) * 4
      // Lienzo sin leer: no se sabe qué hay, y mejor mostrarlo.
      if (pixels[i + 3] === 0) return true
      const light = 0.3 * (pixels[i] ?? 0) + 0.59 * (pixels[i + 1] ?? 0) + 0.11 * (pixels[i + 2] ?? 0)
      low = Math.min(low, light)
      high = Math.max(high, light)
    }
    if (high - low > CONTRAST) rows++
  }
  return rows >= 3
}

/** Mira el lienzo recién dibujado, en el mismo cuadro. Hay navegadores que no avisan ningún error y dibujan solo cielo. */
export function isDrawn(canvas: HTMLCanvasElement): boolean {
  const small = document.createElement('canvas')
  small.width = SIDE
  small.height = SIDE
  const pen = small.getContext('2d', { willReadFrequently: true })
  if (!pen) return true
  try {
    pen.drawImage(canvas, 0, 0, SIDE, SIDE)
    return showsMoreThanSky(pen.getImageData(0, 0, SIDE, SIDE).data, SIDE)
  } catch {
    return true
  }
}
