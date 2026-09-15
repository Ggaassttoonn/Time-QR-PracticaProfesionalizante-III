import Brand from './Brand'
import './styles/dashboard.css'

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

export default function DashboardView({ user, onLogout }) {
  const name = user.name ?? user.email

  return (
    <main className="dash-wrap">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <nav className="dash-nav" aria-label="Navegación">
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
        <div className="dash-hero">
          <img className="hero-a" src="/Diseños/watermarked_img_9784656567511527941.jpg" alt="Banner 1" />
          <img className="hero-b" src="/Diseños/watermarked_img_8175126653370964177.jpg" alt="Banner 2" />
          <div className="dash-brand" aria-label="Time QR">
            <Brand />
            <span className="dash-tagline">Sencillo y rápido</span>
          </div>
          <PhoneMockup />
        </div>

        <header className="topbar">
          <div className="topbar-title">
            <h1>Panel admin</h1>
            <p>{name} · Administración y prueba del flujo QR</p>
          </div>
          <button className="btn-glass" onClick={onLogout}>
            Cerrar sesión
          </button>
        </header>
      </section>
    </main>
  )
}