// =============================================================================
// ARCHIVO: frontend/src/utils/media.js
// FUNCION: Helpers para detectar enlaces de YouTube, Vimeo, videos directos o
// GIFs y construir URLs embebibles listas para usar en MediaRenderer.
// =============================================================================
/**
 * Utilidades para detección y manejo de archivos y URLs multimedia (videos, GIF e imágenes).
 */

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.ogg', '.mov', '.m4v', '.avi', '.mkv']

export function isYoutubeUrl(url) {
  if (!url || typeof url !== 'string') return false
  return /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))/i.test(url)
}

export function getYoutubeId(url) {
  if (!url || typeof url !== 'string') return null
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([a-zA-Z0-9_-]{11})/i)
  return m ? m[1] : null
}

export function getYoutubeEmbedUrl(url, { controls = false, autoPlay = true, loop = true, muted = true } = {}) {
  const id = getYoutubeId(url)
  if (!id) return url
  const params = new URLSearchParams()
  if (autoPlay) params.set('autoplay', '1')
  if (muted) params.set('mute', '1')
  if (loop) {
    params.set('loop', '1')
    params.set('playlist', id)
  }
  if (!controls) params.set('controls', '0')
  params.set('playsinline', '1')
  params.set('modestbranding', '1')
  params.set('rel', '0')
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`
}

export function isVimeoUrl(url) {
  if (!url || typeof url !== 'string') return false
  return /vimeo\.com\/(?:video\/)?([0-9]+)/i.test(url)
}

export function getVimeoId(url) {
  if (!url || typeof url !== 'string') return null
  const m = url.match(/vimeo\.com\/(?:video\/)?([0-9]+)/i)
  return m ? m[1] : null
}

export function getVimeoEmbedUrl(url, { controls = false, autoPlay = true, loop = true, muted = true } = {}) {
  const id = getVimeoId(url)
  if (!id) return url
  const params = new URLSearchParams()
  if (autoPlay) params.set('autoplay', '1')
  if (muted) params.set('muted', '1')
  if (loop) params.set('loop', '1')
  if (!controls) {
    params.set('controls', '0')
    params.set('background', '1')
  }
  params.set('playsinline', '1')
  return `https://player.vimeo.com/video/${id}?${params.toString()}`
}

export function isVideoUrl(url) {
  if (!url || typeof url !== 'string') return false
  if (isYoutubeUrl(url) || isVimeoUrl(url)) return true
  const clean = url.split('?')[0].split('#')[0].toLowerCase()
  if (VIDEO_EXTENSIONS.some((ext) => clean.endsWith(ext))) return true
  if (clean.startsWith('data:video/')) return true
  if (clean.includes('/uploads/') && VIDEO_EXTENSIONS.some((ext) => clean.includes(ext))) return true
  return false
}

export function isGifUrl(url) {
  if (!url || typeof url !== 'string') return false
  const clean = url.split('?')[0].split('#')[0].toLowerCase()
  if (clean.endsWith('.gif') || clean.startsWith('data:image/gif')) return true
  if (/giphy\.com\/media|tenor\.com\/view|media\.tenor\.com/i.test(url)) return true
  return false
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
