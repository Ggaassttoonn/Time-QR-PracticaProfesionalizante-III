import Brand from './Brand'
import EventoCard from './EventoCard'
import { eventos } from '../data/eventos'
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

const STATS = [
  { label: 'Entradas emitidas', value: '1.284', delta: '+12% vs ayer', d: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5' },
  { label: 'QR escaneados', value: '863', delta: '+8% vs ayer', d: 'M3 7V3h4M9 7V3h4M3 17v4h4M9 17v4h4M5 12h.01M12 12h.01M19 12h.01M14.5 7.5l-5 9' },
  { label: 'Eventos activos', value: String(eventos.length).padStart(2, '0'), delta: '3 próximos esta semana', d: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM15 14l-4 2v-4z' },
  { label: 'Asistencia', value: '67%', delta: '+4% hoy', d: 'M12 21s-7-4.5-9.5-8C.5 9.5 2 6 5.5 6c2 0 3.5 1 4.5 2.5C11 6.5 12.5 6 14.5 6 18 6 19.5 9.5 17.5 13c-2.5 3.5-5.5 8-5.5 8z' },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

const PHONE_SCREEN = '/Diseños/app-login.png'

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

        <nav className="dash-nav" aria-label="Navegación">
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
        </nav>

        <header className="topbar">
          <div className="topbar-title">
            <h1>Panel admin</h1>
            <p>{name} · Administración y prueba del flujo QR</p>
          </div>
          <button className="btn-glass" onClick={onLogout}>
            Cerrar sesión
          </button>
        </header>

        <section className="stats">
          {STATS.map((stat) => (
            <div className="stat-card" key={stat.label}>
              <div className="stat-top">
                <span className="stat-label">{stat.label}</span>
                <span className="stat-icon" aria-hidden="true" />
              </div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-delta">
                <strong>{stat.delta.split(' ')[0]}</strong> {stat.delta.split(' ').slice(1).join(' ')}
              </div>
            </div>
          ))}
        </section>

        <section className="eventos-section">
          <h2>Eventos</h2>
          <p className="ev-sub">Próximos eventos con entrada QR activa</p>
          <div className="eventos-row">
            {eventos.map((evento) => (
              <EventoCard key={evento.name} evento={evento} />
            ))}
          </div>
        </section>
      </section>
    </main>
  )
}