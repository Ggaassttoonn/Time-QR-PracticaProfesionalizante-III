import { useEffect, useRef, useState } from 'react'
import Brand from './Brand'
import BentoGrid from './BentoGrid'
import { useMouseParallax, useScrollParallax } from '../hooks/useParallax'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'

function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const NAV = [
  { label: 'Panel', href: '/dashboard', active: true, d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '#', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Entradas', href: '#', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
  { label: 'Admins', href: '#', d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

const PHONE_SCREEN = '/Diseños/app-login-timeqr.png'

function PhoneMockup() {
  return <img className="dash-app" src={PHONE_SCREEN} alt="App de login" />
}

const HOME_TILT_MAX = 14

function TiltFooter() {
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glare: 0, glareX: 50, glareY: 50 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = null

    function onMove(e) {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setTilt({
          rx: (0.5 - py) * HOME_TILT_MAX,
          ry: (px - 0.5) * HOME_TILT_MAX,
          glare: 1,
          glareX: px * 100,
          glareY: py * 100,
        })
      })
    }

    function onLeave() {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setTilt({ rx: 0, ry: 0, glare: 0, glareX: 50, glareY: 50 }))
    }

    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section
      ref={ref}
      className="dash-footer tilt-card"
      style={{ '--rx': `${tilt.rx}deg`, '--ry': `${tilt.ry}deg` }}
    >
      <img className="tilt-image" src="/Diseños/footer.jpg" alt="Cierre Time QR" draggable="false" />
      <span
        className="tilt-glare"
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.28), transparent 55%)`,
          opacity: tilt.glare,
        }}
      />
    </section>
  )
}

export default function DashboardView({ user, onLogout, theme }) {
  const name = user.name ?? user.email
  const scrollParallax = useScrollParallax(0.22)
  const mouse = useMouseParallax(10)

  // Confetti global desde CommandPalette
  useEffect(() => {
    function onConfetti() {
      document.querySelector('.bento-qr')?.click()
    }
    window.addEventListener('timeqr:confetti', onConfetti)
    return () => window.removeEventListener('timeqr:confetti', onConfetti)
  }, [])

  return (
    <main className="dash-wrap">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <nav className="dash-nav glass-nav" aria-label="Navegación">
        <div className="dash-nav-inner">
          {NAV.map((item) => (
            <a
              key={item.label}
              className={`dash-link${item.active ? ' active' : ''}`}
              href={item.href}
              onClick={(e) => item.href === '#' && e.preventDefault()}
            >
              <Icon d={item.d} />
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <section className="dash-main">
        <div className="dash-hero parallax">
          <img
            className="hero-a"
            src="/Diseños/watermarked_img_9784656567511527941.jpg"
            alt="Banner 1"
            style={{ transform: `translate3d(0, ${scrollParallax * 0.35}px, 0) scale(1.06)` }}
          />
          <img
            className="hero-b"
            src="/Diseños/watermarked_img_8175126653370964177.jpg"
            alt="Banner 2"
            style={{ transform: `translate3d(0, ${scrollParallax * 0.18}px, 0) scale(1.06)` }}
          />
          <div
            className="dash-brand"
            aria-label="Time QR"
            style={{ transform: `translate3d(${mouse.x * 0.6}px, ${mouse.y * 0.6}px, 0)` }}
          >
            <Brand />
            <span className="dash-tagline">Sencillo y rápido</span>
          </div>
          <div style={{ transform: `translate3d(${mouse.x * -0.9}px, ${mouse.y * -0.5}px, 0)` }}>
            <PhoneMockup />
          </div>
        </div>

        <header className="topbar glass">
          <div className="topbar-title">
            <h1>Panel admin</h1>
            <p>{name} · Administración y prueba del flujo QR</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  {theme.isDark ? (
                    <path d="M12 3a6 6 0 0 0 9 9c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9z" />
                  ) : (
                    <g>
                      <circle cx="12" cy="12" r="5" />
                      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                    </g>
                  )}
                </svg>
                {theme.isDark ? 'Modo claro' : 'Modo oscuro'}
              </button>
            )}
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </div>
        </header>

        <BentoGrid />

        <TiltFooter />
      </section>
    </main>
  )
}