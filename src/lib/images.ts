/** Demo-Bilder heißen "demo:<name>". Die Demodaten melden sie hier an, im Echtbetrieb bleibt die Liste leer. */
const demo = new Map<string, string>()
export function registerDemoImages(files: Record<string, string>) {
  for (const [path, url] of Object.entries(files)) demo.set(path.split('/').pop()!.replace('.webp', ''), url)
}

/**
 * Adresse eines Bildes. Mit `width` als Vorschau: Der Bildserver liefert dann eine kleine Fassung (`?w=320` oder `?w=640`).
 * Kennt er den Parameter nicht, kommt das Original. Andere Schreibweise beim Bilddienst: nur hier ändern.
 */
export function imageUrl(ref: string, width?: 320 | 640): string {
  if (ref.startsWith('demo:')) return demo.get(ref.slice(5)) ?? ''
  if (!width || !/^(https?:\/\/|\/)/.test(ref)) return ref
  return `${ref}${ref.includes('?') ? '&' : '?'}w=${width}`
}

/** Verkleinert Fotos vor dem Upload (spart Bandbreite und hält die Demo im localStorage-Limit). */
export async function downscale(file: File, max = 1280, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // durchsichtige PNGs würden als JPG sonst schwarz
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Bild konnte nicht gelesen werden'))), 'image/jpeg', quality))
}
