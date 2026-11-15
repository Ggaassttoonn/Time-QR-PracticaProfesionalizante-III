/**
 * Utilidades para detección y manejo de archivos multimedia (videos, GIF e imágenes).
 */

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.ogg', '.mov', '.m4v', '.avi', '.mkv']

export function isVideoUrl(url) {
  if (!url || typeof url !== 'string') return false
  const clean = url.split('?')[0].split('#')[0].toLowerCase()
  if (VIDEO_EXTENSIONS.some((ext) => clean.endsWith(ext))) return true
  if (clean.startsWith('data:video/')) return true
  if (clean.includes('/uploads/') && VIDEO_EXTENSIONS.some((ext) => clean.includes(ext))) return true
  return false
}

export function isGifUrl(url) {
  if (!url || typeof url !== 'string') return false
  const clean = url.split('?')[0].split('#')[0].toLowerCase()
  return clean.endsWith('.gif') || clean.startsWith('data:image/gif')
}

export function isVideoFile(file) {
  if (!file) return false
  if (file.type && file.type.startsWith('video/')) return true
  const name = file.name ? file.name.toLowerCase() : ''
  return VIDEO_EXTENSIONS.some((ext) => name.endsWith(ext))
}

export function isGifFile(file) {
  if (!file) return false
  if (file.type === 'image/gif') return true
  const name = file.name ? file.name.toLowerCase() : ''
  return name.endsWith('.gif')
}
