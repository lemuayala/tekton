import type { ChatImage } from '@tekton/domain'

/** Alcanza para leer las cotas de un croquis; más grande solo gasta más. */
const MAX_SIDE = 2000

export interface Photo extends ChatImage {
  id: string
  name: string
  preview: string
}

/**
 * Achica la foto y la vuelve a dibujar en el navegador: así viaja sin los datos ocultos (la ubicación, por ejemplo).
 * Falla si el navegador no sabe abrir el formato, como pasa con HEIC en Windows.
 */
export async function readPhoto(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('El navegador no pudo preparar la foto')
  // Un PNG con fondo transparente quedaría negro al pasar a JPEG.
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const preview = canvas.toDataURL('image/jpeg', 0.85)
  return {
    id: crypto.randomUUID(),
    name: file.name,
    preview,
    mediaType: 'image/jpeg',
    data: preview.slice(preview.indexOf(',') + 1),
  }
}
