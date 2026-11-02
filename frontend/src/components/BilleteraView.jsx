import { useState } from 'react'
import AdminNav from './AdminNav'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'
import './styles/wallet.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Billetera', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const CARDS = [
  {
    id: 'stripe',
    brand: 'Entradas',
    label: 'Titular',
    value: 'ALEX SMITH',
    hidden: '**** 4242',
    number: '5524 9910 4242',
  },
  {
    id: 'wise',
    brand: 'Catering',
    label: 'Empresa',
    value: 'STUDIO LLC',
    hidden: '**** 8810',
    number: '9012 4432 8810',
  },
  {
    id: 'paypal',
    brand: 'Estacionamiento',
    label: 'Email',
    value: 'hello@work.com',
    hidden: '**** 0094',
    number: '3312 0045 0094',
  },
]

export default function BilleteraView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const [balanceVisible, setBalanceVisible] = useState(false)
  const [activeCard, setActiveCard] = useState(null)
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    active: item.href === '/billetera'
      ? pathname === '/billetera' || pathname === '/entradas'
      : pathname === item.href,
  }))

  return (
    <main className="dash-wrap wallet-page">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <AdminNav
        items={navItems}
        onNavigate={onNavigate}
        actions={
          <>
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button">
                {theme.isDark ? 'Modo claro' : 'Modo oscuro'}
              </button>
            )}
            <button className="kbd-hint kbd-hint--inline" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
              <span>⌘</span> <kbd>Ctrl+K</kbd>
            </button>
            <button className="btn-glass" onClick={onLogout} type="button">
              Cerrar sesión
            </button>
          </>
        }
      />

      <section className="wallet-app" aria-labelledby="wallet-title">
        <header className="wallet-app__header">
          <span>TIMEQR · FINANZAS</span>
          <h1 id="wallet-title">Billetera</h1>
          <p>Tus tarjetas y tu saldo, siempre a mano.</p>
        </header>

        <div className="wallet-app__scene">
          <div className={`wallet${balanceVisible ? ' is-revealed' : ''}`}>
            <div className="wallet-back" />

            {CARDS.map((card) => (
              <button
                type="button"
                className={`card ${card.id}${activeCard === card.id ? ' is-active' : ''}`}
                key={card.id}
                onClick={() => setActiveCard((current) => current === card.id ? null : card.id)}
                aria-label={`${card.brand}: mostrar u ocultar número de tarjeta`}
                aria-pressed={activeCard === card.id}
              >
                <span className="card-inner">
                  <span className="card-top">
                    <span>{card.brand}</span>
                    <span className="chip" aria-hidden="true" />
                  </span>
                  <span className="card-bottom">
                    <span className="card-info">
                      <span className="label">{card.label}</span>
                      <span className="value">{card.value}</span>
                    </span>
                    <span className="card-number-wrapper">
                      <span className="hidden-stars">{card.hidden}</span>
                      <span className="card-number">{card.number}</span>
                    </span>
                  </span>
                </span>
              </button>
            ))}

            <div className="pocket">
              <svg className="pocket-svg" viewBox="0 0 280 160" fill="none" aria-hidden="true">
                <path
                  d="M 0 20 C 0 10, 5 10, 10 10 C 20 10, 25 25, 40 25 L 240 25 C 255 25, 260 10, 270 10 C 275 10, 280 10, 280 20 L 280 120 C 280 155, 260 160, 240 160 L 40 160 C 20 160, 0 155, 0 120 Z"
                  fill="#1e341e"
                />
                <path
                  d="M 8 22 C 8 16, 12 16, 15 16 C 23 16, 27 29, 40 29 L 240 29 C 253 29, 257 16, 265 16 C 268 16, 272 16, 272 22 L 272 120 C 272 150, 255 152, 240 152 L 40 152 C 25 152, 8 152, 8 120 Z"
                  stroke="#3d5635"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                />
              </svg>
              <div className="pocket-content">
                <div className="balance-wrap" aria-live="polite">
                  <div className="balance-stars">******</div>
                  <div className="balance-real">$12,450.00</div>
                </div>
                <div className="balance-label">Saldo total</div>
                <button
                  type="button"
                  className="eye-icon-wrapper"
                  onClick={() => setBalanceVisible((visible) => !visible)}
                  aria-label={balanceVisible ? 'Ocultar saldo' : 'Mostrar saldo'}
                  aria-pressed={balanceVisible}
                >
                  <svg className="eye-icon eye-slash" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                    <line x1="3" y1="3" x2="21" y2="21" />
                  </svg>
                  <svg className="eye-icon eye-open" width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
