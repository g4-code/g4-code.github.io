const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_EDGE = 256
const MAX_BYTES = 100 * 1024

export class AvatarError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AvatarError'
  }
}

export function avatarStorageKey(playerId: string): string {
  return `ligabb_avatar_${playerId}`
}

export function loadAvatar(playerId: string): string | null {
  try {
    return localStorage.getItem(avatarStorageKey(playerId))
  } catch {
    return null
  }
}

export function saveAvatar(playerId: string, dataUrl: string): void {
  localStorage.setItem(avatarStorageKey(playerId), dataUrl)
}

function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',')
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((base64.length * 3) / 4) - padding
}

function encodeUnderLimit(canvas: HTMLCanvasElement): string | null {
  const webp = fitQuality(canvas, 'image/webp')
  if (webp) return webp
  const jpeg = fitQuality(canvas, 'image/jpeg')
  if (jpeg) return jpeg

  let source: HTMLCanvasElement = canvas
  for (let step = 0; step < 4; step += 1) {
    const next = document.createElement('canvas')
    next.width = Math.max(1, Math.round(source.width * 0.75))
    next.height = Math.max(1, Math.round(source.height * 0.75))
    const ctx = next.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(source, 0, 0, next.width, next.height)
    source = next
    const smaller = fitQuality(source, 'image/jpeg')
    if (smaller) return smaller
  }

  return null
}

function fitQuality(canvas: HTMLCanvasElement, type: 'image/webp' | 'image/jpeg'): string | null {
  let quality = 0.86
  let dataUrl = canvas.toDataURL(type, quality)
  if (type === 'image/webp' && !dataUrl.startsWith('data:image/webp')) return null

  while (dataUrlBytes(dataUrl) > MAX_BYTES && quality > 0.42) {
    quality = Math.round((quality - 0.08) * 100) / 100
    dataUrl = canvas.toDataURL(type, quality)
  }

  return dataUrlBytes(dataUrl) <= MAX_BYTES ? dataUrl : null
}

/** Resize within 256px (contain) and compress to at most 100 KB. */
export async function fileToAvatarDataUrl(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new AvatarError('Solo se aceptan imágenes JPEG, PNG o WebP.')
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new AvatarError('No se pudo procesar la foto.')
  }

  try {
    if (bitmap.width < 1 || bitmap.height < 1) {
      throw new AvatarError('No se pudo procesar la foto.')
    }

    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new AvatarError('No se pudo procesar la foto.')
    ctx.drawImage(bitmap, 0, 0, width, height)

    const encoded = encodeUnderLimit(canvas)
    if (!encoded) {
      throw new AvatarError('La foto sigue siendo muy pesada después de comprimirla.')
    }
    return encoded
  } finally {
    bitmap.close()
  }
}
