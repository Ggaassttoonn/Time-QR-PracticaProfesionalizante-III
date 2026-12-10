// =============================================================================
// ARCHIVO: frontend/src/components/BentoGrid.jsx
// FUNCION: Grilla modular Bento del panel con contadores animados, tarjeta de
// generacion y copia de codigo QR de entrada, skeleton de carga y confeti.
// =============================================================================
import { useEffect, useState } from 'react'
import useCountUp from '../hooks/useCountUp'
import Confetti from './Confetti'
import './styles/bento.css'
import './styles/premium.css'
import './styles/god.css'

const STATS = [
  { id: 'tickets', label: 'Entradas vendidas', value: 1234, format: (n) => n.toLocaleString('es-AR') },
  { id: 'revenue', label: 'Recaudación', value: 856000, format: (n) => `$${n.toLocaleString('es-AR')}` },
  { id: 'events', label: 'Eventos activos', value: 5, format: (n) => n },
  { id: 'capacity', label: 'Aforo promedio', value: 89, format: (n) => `${n}%` },
]

const SKELETON_KINDS = ['featured', 'stat', 'stat', 'stat', 'stat', 'mini', 'mini', 'wide']

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z" />
    </svg>
  )
}

function StatCard({ stat, delay }) {
  const value = useCountUp(stat.value, { delay })

  return (
    <article className="bento-card bento-stat glass" style={{ '--d': `${delay}ms` }}>
      <p className="bento-stat-value">{stat.format(value)}</p>
      <p className="bento-stat-label">{stat.label}</p>
    </article>
  )
}

export default function BentoGrid() {
  const [loading, setLoading] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1400)
    return () => clearTimeout(timer)
  }, [])

  function handleQrClick() {
    setShowConfetti(true)
  }

  if (loading) {
    return (
      <section className="bento" aria-label="Cargando resumen">
        {SKELETON_KINDS.map((kind, i) => (
          <div key={i} className={`bento-skeleton bento-sk-${kind}`} />
        ))}
      </section>
    )
  }

  return (
    <section className="bento" aria-label="Resumen del panel">
      <Confetti active={showConfetti} onDone={() => setShowConfetti(false)} />
      {/* Evento destacado (2x2) */}
      <article className="bento-card bento-featured glass" style={{ '--d': '0ms' }}>
        <img src="/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg" alt="Metallica — And Justice For All" />
        <div className="bento-overlay" aria-hidden="true" />
        <div className="bento-featured-info">
          <span className="bento-tag">Evento destacado</span>
          <h2>…And Justice For All</h2>
          <p>Metallica Tribute Night · Sáb 20 Sep · 21:00</p>
          <button className="bento-btn" type="button">Ver evento</button>
        </div>
      </article>

      {/* Stats animados */}
      {STATS.map((stat, i) => (
        <StatCard key={stat.id} stat={stat} delay={120 * (i + 1)} />
      ))}

      {/* Eventos secundarios */}
      <article className="bento-card bento-mini glass" style={{ '--d': '600ms' }}>
        <img src="/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg" alt="Ozzy Osbourne — No More Tears" />
        <div className="bento-overlay" aria-hidden="true" />
        <div className="bento-mini-info">
          <h3>Ozzy Osbourne</h3>
          <p>No More Tears · Vie 26 Sep</p>
        </div>
      </article>

      <article className="bento-card bento-mini glass" style={{ '--d': '720ms' }}>
        <img src="/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg" alt="Pink Floyd — Wish You Were Here" />
        <div className="bento-overlay" aria-hidden="true" />
        <div className="bento-mini-info">
          <h3>Pink Floyd</h3>
          <p>Wish You Were Here · Sáb 04 Oct</p>
        </div>
      </article>

      {/* Acción: escanear QR (ancho) — premium glass + glow */}
      <article className="bento-card bento-qr glass" style={{ '--d': '840ms' }} role="button" tabIndex={0} onClick={handleQrClick} onKeyDown={(e) => e.key === 'Enter' && handleQrClick()} aria-label="Escanear entradas — celebrar">
        <span className="bento-qr-icon"><QrIcon /></span>
        <div className="bento-qr-text">
          <h3>Escanear entradas</h3>
          <p>Validá los QR en puerta en tiempo real</p>
        </div>
        <span className="bento-qr-arrow" aria-hidden="true">→</span>
      </article>
    </section>
  )
}
