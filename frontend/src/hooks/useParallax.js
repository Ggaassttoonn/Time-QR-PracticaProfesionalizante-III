// =============================================================================
// ARCHIVO: frontend/src/hooks/useParallax.js
// FUNCION: Custom hooks (useScrollParallax y useMouseParallax) para aplicar
// desplazamientos suaves segun el scroll vertical o la posicion del puntero.
// =============================================================================
import { useEffect, useState } from 'react'

/**
 * Parallax ligero:
 * - scrollY → offset para capas con distinta velocidad
 * - mouse → desplazamiento sutil para efecto 3D (opcional)
 */
export function useScrollParallax(speed = 0.35) {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    let ticking = false
    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setOffset(window.scrollY * speed)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [speed])

  return offset
}

export function useMouseParallax(strength = 12) {
  const [pos, setPos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    function onMove(e) {
      const x = (e.clientX / window.innerWidth - 0.5) * strength
      const y = (e.clientY / window.innerHeight - 0.5) * strength
      setPos({ x, y })
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [strength])

  return pos
}
