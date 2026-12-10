// =============================================================================
// ARCHIVO: frontend/src/components/AdminNav.jsx
// FUNCION: Barra de navegacion principal reutilizada en todas las vistas internas.
// Contiene los botones de menu (Panel, Eventos, Catering, Mis Tickets, Estacionamientos,
// Calendario, Admins), selector de tema claro/oscuro, perfil de usuario y boton de Salir.
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

export function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

// En las páginas internas de categorías invertimos todos los links de la
// barra superior respecto del tema activo.
function NavLink({ item, onNavigate, invertLinks = false }) {
  return (
    <a
      className={`dash-link${item.active ? ' active' : ''}${invertLinks ? ' dash-link--inverted' : ''}`}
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

export default function AdminNav({ items = [], onNavigate, actions, brand, contact, lang, invertLinks = false }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [qr, setQr] = useState(null)
  const [split, setSplit] = useState(() => Math.ceil(items.length / 2))
  const [internal, setInternal] = useState(false)
  const navRef = useRef(null)
  const langRef = useRef(null)
  const innerRef = useRef(null)
  const extrasRef = useRef(null)
  const measureRef = useRef(null)

  // Las páginas internas (sin wrapper .dash-lux-nav) llevan acciones extra
  // en la barra: colapsan antes para no apretar el logo.
  useLayoutEffect(() => {
    setInternal(!navRef.current?.closest('.dash-lux-nav'))
  }, [])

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

  // Reparto izq/der del logo: medido, para que ningún lado desborde sobre el otro.
  // La derecha además carga el CTA + idioma, así que el corte no es 50/50.
  useLayoutEffect(() => {
    let cancelled = false

    function compute() {
      const inner = innerRef.current
      const meas = measureRef.current
      if (!inner || !meas) return

      const natural = [...meas.querySelectorAll('a')].map((a) => a.getBoundingClientRect().width)
      if (!natural.length || natural.some((w) => w <= 0)) return

      const brandEl = inner.querySelector('.maison-brand')
      const groupEl = inner.querySelector('.maison-group')
      const extras = extrasRef.current

      const cs = getComputedStyle(inner)
      const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
      const colGap = parseFloat(cs.columnGap) || 0
      const linkGap = groupEl ? (parseFloat(getComputedStyle(groupEl).columnGap) || 0) : 16
      const brandW = brandEl ? brandEl.getBoundingClientRect().width : 0
      const extrasW = extras ? extras.getBoundingClientRect().width : 0

      // 1fr + 1fr alrededor del logo: cada lado tiene la mitad
      const perSide = (inner.clientWidth - pad - brandW - 2 * colGap) / 2 - 4
      if (perSide <= 0) return

      // Elegir el corte mínimo tal que lo que quede a la derecha (links + extras)
      // entre en su columna; el resto va a la izquierda.
      let s = 0
      while (s < natural.length) {
        let rightW = extrasW
        for (let k = s; k < natural.length; k += 1) rightW += natural[k] + linkGap
        if (rightW <= perSide) break
        s += 1
      }
      // Si la izquierda desborda pero la derecha tiene aire, mover el último
      // link de la izquierda hacia la derecha.
      while (s > 1) {
        let leftW = 0
        for (let k = 0; k < s; k += 1) leftW += natural[k] + linkGap
        if (leftW <= perSide) break
        let rightW = extrasW
        for (let k = s; k < natural.length; k += 1) rightW += natural[k] + linkGap
        if (rightW + natural[s - 1] + linkGap > perSide) break
        s -= 1
      }
      if (!cancelled) setSplit(s)
    }

    compute()
    const t = window.setTimeout(compute, 400)
    if (document.fonts?.ready) document.fonts.ready.then(compute).catch(() => {})
    window.addEventListener('resize', compute)
    return () => {
      cancelled = true
      window.clearTimeout(t)
      window.removeEventListener('resize', compute)
    }
  }, [items])

  const leftItems = items.slice(0, split)
  const rightItems = items.slice(split)

  function goHome(e) {
    e?.preventDefault()
    if (onNavigate) onNavigate('/dashboard')
    else window.location.assign('/dashboard')
    setMobileOpen(false)
  }

  return (
    <nav ref={navRef} className={`dash-nav glass-nav maison-nav${internal ? ' maison-nav--internal' : ''}`} aria-label="Navegación principal">
      <div className="maison-nav-inner" ref={innerRef}>
        {/* Medición oculta: ancho real de cada link para repartir izq/der */}
        <span className="maison-measure" aria-hidden="true" ref={measureRef}>
          {items.map((item) => (
            <a key={item.label} className="dash-link" href="#" tabIndex={-1}>
              {item.label}
            </a>
          ))}
        </span>

        {/* Izquierda — como SERVICES / FLOTTE / ACTUALITÉS */}
        <div className="maison-group maison-left">
          <div className="maison-links">
            {leftItems.map((item) => (
              <NavLink key={item.label} item={item} onNavigate={onNavigate} invertLinks={invertLinks} />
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
              <NavLink key={item.label} item={item} onNavigate={onNavigate} invertLinks={invertLinks} />
            ))}
          </div>
          <span className="maison-extras" ref={extrasRef}>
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
          </span>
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
            <NavLink item={item} onNavigate={onNavigate} invertLinks={invertLinks} />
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
