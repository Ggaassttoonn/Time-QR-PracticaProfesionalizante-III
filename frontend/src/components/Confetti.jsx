// =============================================================================
// ARCHIVO: frontend/src/components/Confetti.jsx
// FUNCION: Componente visual ligero de lluvia de confeti animado para celebrar
// validaciones exitosas de entradas y generacion de tickets QR.
// =============================================================================
import { useEffect, useRef, useState } from 'react'

const PALETTE = [
  '#ffffff',
  '#a5b4fc',
  '#60a5fa',
  '#34d399',
  '#fbbf24',
  '#f472b6',
  '#c084fc',
  '#f87171',
]

function randomBetween(a, b) {
  return a + Math.random() * (b - a)
}

function makePieces(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: randomBetween(2, 98),
    delay: randomBetween(0, 0.45),
    duration: randomBetween(1.9, 3.1),
    wobbleDur: randomBetween(0.7, 1.15),
    sizeW: randomBetween(7, 12),
    sizeH: randomBetween(9, 18),
    color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    drift: `${randomBetween(-70, 70).toFixed(0)}px`,
    wobble: `${randomBetween(-28, 28).toFixed(0)}px`,
    rotate: randomBetween(0, 360),
    borderRadius: Math.random() > 0.5 ? '2px' : '999px',
  }))
}

/**
 * Capa de confetti. Se monta solo cuando `active` es true y se auto-desmonta
 * tras `duration` ms. No requiere librerías externas.
 */
export default function Confetti({ active, count = 90, duration = 3400, onDone }) {
  const [pieces, setPieces] = useState([])
  // onDone es normalmente una arrow inline: si entrase en las deps del
  // effect, cada re-render del padre (p.ej. el parallax de mouse)
  // reiniciaria el timer y regeneraria las piezas.
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(() => {
    if (!active) return
    // Las piezas se generan en un timer (asincrono): no hay render en cascada.
    let t = null
    const start = setTimeout(() => {
      setPieces(makePieces(count))
      t = setTimeout(() => {
        setPieces([])
        onDoneRef.current?.()
      }, duration)
    }, 0)
    return () => {
      clearTimeout(start)
      clearTimeout(t)
    }
  }, [active, count, duration])

  if (!active || pieces.length === 0) return null

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: p.sizeW,
            height: p.sizeH,
            background: p.color,
            borderRadius: p.borderRadius,
            animationDelay: `${p.delay}s, ${p.delay}s, ${p.delay}s`,
            animationDuration: `${p.duration}s, ${p.wobbleDur}s, ${p.duration}s`,
            '--drift': p.drift,
            '--wobble': p.wobble,
            rotate: `${p.rotate}deg`,
          }}
        />
      ))}
    </div>
  )
}
