import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

export function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

function NavLink({ item, onNavigate }) {
  return (
    <a
      className={`dash-link${item.active ? ' active' : ''}`}
      href={item.href}
      onClick={(e) => {
        if (item.href.startsWith('#')) {
          e.preventDefault()
          if (item.href === '#') return
          document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return
        }
        if (item.href.startsWith('/')) {
          e.preventDefault()
          onNavigate?.(item.href)
          const hashIndex = item.href.indexOf('#')
          if (hashIndex !== -1) {
            const hash = item.href.slice(hashIndex)
            window.setTimeout(() => {
              document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }, 200)
          }
        }
      }}
    >
      {item.label}
    </a>
  )
}

export default function AdminNav({ items = [], onNavigate, actions, brand, contact, lang }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [qr, setQr] = useState(null)
  const langRef = useRef(null)

  useEffect(() => {
    QRCode.toDataURL('TIME QR', {
      width: 300,
      margin: 3,
      color: { dark: '#0a0a0a', light: '#ffffff' },
    }).then(setQr)
  }, [])

  useEffect(() => {
    function onDocClick(e) {
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        setLangOpen(false)
        setMobileOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  // Reparto como en la referencia: mitad a la izquierda, mitad a la derecha del logo
  const mid = Math.ceil(items.length / 2)
  const leftItems = items.slice(0, mid)
  const rightItems = items.slice(mid)

  function goHome(e) {
    e?.preventDefault()
    if (onNavigate) onNavigate('/dashboard')
    else window.location.assign('/dashboard')
    setMobileOpen(false)
  }

  return (
    <nav className="dash-nav glass-nav maison-nav" aria-label="Navegación principal">
      <div className="maison-nav-inner">
        {/* Izquierda — como SERVICES / FLOTTE / ACTUALITÉS */}
        <div className="maison-group maison-left">
          <div className="maison-links">
            {leftItems.map((item) => (
              <NavLink key={item.label} item={item} onNavigate={onNavigate} />
            ))}
          </div>
        </div>

        {/* Centro — logo QR original de TimeQr */}
        {brand ?? (
          <button type="button" className="maison-brand" onClick={goHome} aria-label="Time QR — ir al panel">
            <span className="brand-mark" aria-hidden="true">
              {qr ? <img src={qr} alt="" /> : 'QR'}
            </span>
            <span className="brand-name">TimeQr</span>
          </button>
        )}

        {/* Derecha — como LA MAISON + CONTACT burdeos + FR */}
        <div className="maison-group maison-right">
          <div className="maison-links">
            {rightItems.map((item) => (
              <NavLink key={item.label} item={item} onNavigate={onNavigate} />
            ))}
          </div>
          {contact}
          {actions && <span className="maison-inline-actions">{actions}</span>}
          {lang && (
            <div className="maison-lang" ref={langRef}>
              <button
                type="button"
                className="maison-lang-btn"
                aria-haspopup="menu"
                aria-expanded={langOpen}
                onClick={() => setLangOpen((v) => !v)}
              >
                ES
                <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {langOpen && (
                <div className="maison-lang-menu" role="menu">
                  {lang}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Hamburguesa móvil */}
        <button
          type="button"
          className="maison-burger"
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Panel móvil */}
      <div className={`maison-mobile${mobileOpen ? ' is-open' : ''}`}>
        {items.map((item) => (
          <span key={item.label} onClick={() => setMobileOpen(false)}>
            <NavLink item={item} onNavigate={onNavigate} />
          </span>
        ))}
        <span className="maison-mobile-actions" onClick={() => setMobileOpen(false)}>
          {contact}
          {actions}
          {lang}
        </span>
      </div>
    </nav>
  )
}