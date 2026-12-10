// =============================================================================
// ARCHIVO: frontend/src/hooks/useCountUp.js
// FUNCION: Custom hook que anima progresivamente un valor numerico desde 0
// hasta una meta usando requestAnimationFrame y curva easeOutCubic.
// =============================================================================
import { useEffect, useRef, useState } from 'react'

/**
 * Anima un número de 0 a `target` con easing easeOutCubic.
 * @param {number} target  Valor final
 * @param {{ duration?: number, delay?: number }} options
 */
export default function useCountUp(target, { duration = 1400, delay = 0 } = {}) {
  const [value, setValue] = useState(0)
  const rafRef = useRef(null)

  useEffect(() => {
    let startTime = null

    const tick = (now) => {
      if (startTime === null) startTime = now
      const elapsed = now - startTime - delay

      if (elapsed < 0) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))

      if (progress < 1) rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [target, duration, delay])

  return value
}
