// =============================================================================
// ARCHIVO: frontend/src/utils/media.test.js
// FUNCION: Pruebas unitarias de deteccion de formatos multimedia, extraccion de
// IDs y generacion de embeds de YouTube, Vimeo, archivos de video y GIF.
// =============================================================================
import { describe, it, expect } from 'vitest'
import {
  isYoutubeUrl,
  getYoutubeId,
  getYoutubeEmbedUrl,
  isVimeoUrl,
  getVimeoId,
  getVimeoEmbedUrl,
  isVideoUrl,
  isGifUrl,
} from './media'

describe('utils/media', () => {
  describe('YouTube helpers', () => {
    it('detecta URLs de YouTube en distintos formatos', () => {
      expect(isYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true)
      expect(isYoutubeUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true)
      expect(isYoutubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(true)
      expect(isYoutubeUrl('https://example.com/video.mp4')).toBe(false)
      expect(isYoutubeUrl('')).toBe(false)
      expect(isYoutubeUrl(null)).toBe(false)
    })

    it('extrae el ID de 11 caracteres de YouTube', () => {
      expect(getYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
      expect(getYoutubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
      expect(getYoutubeId('https://example.com/otra-cosa')).toBeNull()
    })

    it('construye la URL embed de youtube-nocookie con opciones por defecto', () => {
      const embed = getYoutubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')
      expect(embed).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?')
      expect(embed).toContain('autoplay=1')
      expect(embed).toContain('mute=1')
      expect(embed).toContain('loop=1')
      expect(embed).toContain('playlist=dQw4w9WgXcQ')
      expect(embed).toContain('controls=0')
    })

    it('devuelve la URL original si no es un video de YouTube válido', () => {
      expect(getYoutubeEmbedUrl('https://example.com/foo')).toBe('https://example.com/foo')
    })
  })

  describe('Vimeo helpers', () => {
    it('detecta y extrae IDs de Vimeo', () => {
      expect(isVimeoUrl('https://vimeo.com/123456789')).toBe(true)
      expect(getVimeoId('https://vimeo.com/video/987654321')).toBe('987654321')
      expect(isVimeoUrl('https://example.com/video.mp4')).toBe(false)
    })

    it('construye la URL embed de Vimeo', () => {
      const embed = getVimeoEmbedUrl('https://vimeo.com/123456789')
      expect(embed).toContain('https://player.vimeo.com/video/123456789?')
      expect(embed).toContain('autoplay=1')
      expect(embed).toContain('background=1')
    })
  })

  describe('isVideoUrl y isGifUrl', () => {
    it('reconoce extensiones de video, data URI y embeds', () => {
      expect(isVideoUrl('https://cdn.example.com/promo.mp4?v=1')).toBe(true)
      expect(isVideoUrl('https://cdn.example.com/clip.webm#t=5')).toBe(true)
      expect(isVideoUrl('data:video/mp4;base64,AAAA')).toBe(true)
      expect(isVideoUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(true)
      expect(isVideoUrl('https://cdn.example.com/poster.png')).toBe(false)
    })

    it('reconoce URLs de GIF', () => {
      expect(isGifUrl('https://cdn.example.com/anim.gif')).toBe(true)
      expect(isGifUrl('https://media.giphy.com/media/123/giphy.webp')).toBe(true)
      expect(isGifUrl('https://cdn.example.com/foto.jpg')).toBe(false)
    })
  })
})
