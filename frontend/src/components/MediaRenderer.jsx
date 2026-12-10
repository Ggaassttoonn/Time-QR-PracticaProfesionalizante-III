// =============================================================================
// ARCHIVO: frontend/src/components/MediaRenderer.jsx
// FUNCION: Componente polimorfico que renderiza imagenes, GIFs, archivos de
// video directo o embeds de YouTube y Vimeo con estado vacio de respaldo.
// =============================================================================
import { isVideoUrl, isYoutubeUrl, isVimeoUrl, getYoutubeEmbedUrl, getVimeoEmbedUrl } from '../utils/media'

/**
 * Renderiza videos (directos, YouTube o Vimeo), GIFs o imágenes con manejo de fallback.
 */
export default function MediaRenderer({
  src,
  alt = '',
  className = '',
  style = {},
  controls = false,
  autoPlay = true,
  loop = true,
  muted = true,
  playsInline = true,
  fallback = null,
}) {
  if (!src) {
    return fallback || (
      <div
        className={`media-empty ${className}`}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(255,255,255,0.04)',
          color: 'var(--text-soft, #888)',
          fontSize: 13,
          ...style,
        }}
      >
        Sin multimedia
      </div>
    )
  }

  // YouTube
  if (isYoutubeUrl(src)) {
    const embedUrl = getYoutubeEmbedUrl(src, { controls, autoPlay, loop, muted })
    return (
      <iframe
        src={embedUrl}
        title={alt || 'Video de YouTube'}
        className={className}
        style={{ width: '100%', height: '100%', border: 0, ...style }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    )
  }

  // Vimeo
  if (isVimeoUrl(src)) {
    const embedUrl = getVimeoEmbedUrl(src, { controls, autoPlay, loop, muted })
    return (
      <iframe
        src={embedUrl}
        title={alt || 'Video de Vimeo'}
        className={className}
        style={{ width: '100%', height: '100%', border: 0, ...style }}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    )
  }

  // Video directo (MP4, WebM, Ogg, Mov, etc.)
  if (isVideoUrl(src)) {
    return (
      <video
        src={src}
        className={className}
        style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
        controls={controls}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        playsInline={playsInline}
      />
    )
  }

  // Imagen o GIF animado
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={{ width: '100%', height: '100%', objectFit: 'cover', ...style }}
      loading="lazy"
    />
  )
}
