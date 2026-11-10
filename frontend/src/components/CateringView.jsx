import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import AdminNav from './AdminNav'
import Confetti from './Confetti'
import { listCatering, listEventos, fetchCateringQr, validarCateringQr, crearPagoCatering } from '../api/client'
import CheckoutModal from './CheckoutModal'
import { cateringImageFor } from './cateringImages'
import ServiceEmptyState from './ServiceEmptyState'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Billetera', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const formatPrecio = (precio) =>
  `$ ${Number(precio ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

function CateringQrModal({ item, canValidate, onClose, onValidated }) {
  const [qrData, setQrData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [validating, setValidating] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    fetchCateringQr(item.id)
      .then((res) => {
        if (alive) setQrData(res)
      })
      .catch(async () => {
        const fallbackUrl = `${window.location.origin}/catering/${item.id}`
        const qrDataUrl = await QRCode.toDataURL(fallbackUrl, {
          width: 320,
          margin: 1,
          color: { dark: '#1f4638', light: '#ffffff' },
        })
        if (alive) {
          setQrData({
            catering: item,
            eventName: '',
            url: fallbackUrl,
            qrDataUrl,
          })
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [item])

  async function handleValidate() {
    setValidating(true)
    setError('')
    setMessage('')
    try {
      const res = await validarCateringQr(item.id)
      setMessage(`QR validado correctamente${res.eventName ? ` · ${res.eventName}` : ''}`)
      onValidated?.()
    } catch (err) {
      setError(err.message || 'No se pudo validar el QR de catering')
    } finally {
      setValidating(false)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`QR de ${item.nombre}`}>
      <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 400 }}>
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <span className="catering__tag" style={{ display: 'inline-block', marginBottom: 8 }}>
          {item.categoria}
        </span>
        <h3 className="event-edit-modal__title">{item.nombre}</h3>
        <p className="event-edit-modal__name">
          {qrData?.eventName ? `${qrData.eventName} · ` : ''}
          {formatPrecio(item.precio)}
        </p>

        <div style={{ display: 'grid', placeItems: 'center', margin: '14px 0' }}>
          <div className="qr-box glow strong" style={{ width: 230, height: 230 }}>
            {loading || !qrData?.qrDataUrl ? (
              <span style={{ color: '#22302b' }}>Generando QR…</span>
            ) : (
              <>
                <img src={qrData.qrDataUrl} alt={`QR de ${item.nombre}`} />
                <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                <span className="qr-scanline" aria-hidden="true" />
              </>
            )}
          </div>
        </div>

        {qrData?.url && (
          <p style={{ fontSize: 12, color: 'var(--text-soft)', wordBreak: 'break-all' }}>{qrData.url}</p>
        )}

        {message && <p style={{ color: 'var(--ok)', fontSize: 13, fontWeight: 600 }}>{message}</p>}
        {error && <p className="event-edit-modal__error">{error}</p>}

        <div className="event-edit-modal__actions" style={{ justifyContent: 'center' }}>
          {canValidate && item.activo && (
            <button type="button" className="confirm-btn" onClick={handleValidate} disabled={validating}>
              {validating ? 'Validando…' : 'Validar consumo QR'}
            </button>
          )}
          <button type="button" className="cancel-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CateringView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const paramsVolver = new URLSearchParams(window.location.search)
  const eventoIdVolver = paramsVolver.get('evento') || ''
  const mostrarVolver = paramsVolver.get('volver') === '1' || Boolean(eventoIdVolver)
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Billetera' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const [items, setItems] = useState([])
  const [eventos, setEventos] = useState([])
  const [eventoId, setEventoId] = useState(eventoIdVolver)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedQrItem, setSelectedQrItem] = useState(null)
  const [checkoutItem, setCheckoutItem] = useState(null)
  const [celebrate, setCelebrate] = useState(false)

  const canValidate = user?.rol === 'admin' || user?.rol === 'organizer' || user?.rol === 'staff'

  const load = useCallback(async () => {
    setError('')
    try {
      const [cateringRes, eventosRes] = await Promise.all([listCatering(), listEventos()])
      setItems(cateringRes.catering)
      setEventos(eventosRes.eventos || [])
    } catch (err) {
      setError(err.message || 'No se pudo cargar el catalogo')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial de datos desde la API: setState ocurre tras el await,
    // por lo que no hay render en cascada sincronico.
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])



  const eventoSeleccionado = eventos.find((ev) => String(ev.id) === String(eventoId)) || null
  const sinCateringHabilitado = Boolean(eventoSeleccionado) && !eventoSeleccionado.tiene_catering
  const itemsFiltrados = eventoId
    ? items.filter((item) => String(item.evento_id) === String(eventoId))
    : items

  const categorias = [...new Set(itemsFiltrados.map((item) => item.categoria))].sort()
  const eventosConCatering = new Set(itemsFiltrados.map((item) => item.evento_id)).size

  const stats = [
    { label: 'Items', value: String(itemsFiltrados.length) },
    { label: 'Categorias', value: String(categorias.length) },
    { label: 'Eventos', value: String(eventosConCatering) },
  ]

  return (
    <main className="dash-wrap">
      <Confetti active={celebrate} count={90} onDone={() => setCelebrate(false)} />
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <AdminNav
        items={navItems}
        onNavigate={onNavigate}
        invertLinks
        actions={
          <>
            {mostrarVolver && (
              <button
                type="button"
                className="btn-glass event-preview-back-btn"
                style={{ color: theme?.isDark ? '#000' : '#fff', background: theme?.isDark ? '#fff' : '#000' }}
                onClick={() => {
                  const path = eventoIdVolver ? `/dashboard?evento=${encodeURIComponent(eventoIdVolver)}` : '/dashboard'
                  if (onNavigate) onNavigate(path)
                  else window.location.assign(path)
                }}
              >
                ← Volver a eventos
              </button>
            )}
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button">
                {theme.isDark ? '☀️ Claro' : '🌙 Oscuro'}
              </button>
            )}
            <button className="kbd-hint kbd-hint--inline" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
              <span>⌘</span> <kbd>Ctrl+K</kbd>
            </button>
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </>
        }
      />

      {!mostrarVolver && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, overflow: 'hidden' }}>
            <video src="/videos/disco-square.mp4" autoPlay loop muted playsInline style={{ height: '147vh', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div className="service-video-overlay">
            <p className="service-video-overlay__code">404</p>
            <p className="service-video-overlay__title">Elija un evento</p>
          </div>
        </>
      )}
      {mostrarVolver && (
      <section className="catering catering--page" aria-label="Catalogo de catering">
        <div className="catering__head">
          <h2 className="catering__title">Catering</h2>
          <p className="catering__sub">Catalogo maestro — cada evento ofrece su propia seleccion y QR de consumo</p>
        </div>

        <div className="catering__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="catering__stat">
              <p className="catering__stat-value">{stat.value}</p>
              <p className="catering__stat-label">{stat.label}</p>
            </div>
          ))}
        </div>



        {!loading && eventos.length > 0 && (
          <label className="event-form-label" style={{ maxWidth: 360, marginBottom: '1rem', display: 'block' }}>
            Filtrar por evento
            <select className="event-form-input" value={eventoId} onChange={(e) => setEventoId(e.target.value)}>
              <option value="">Todos los eventos</option>
              {eventos.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.nombre}</option>
              ))}
            </select>
          </label>
        )}

        {loading && <p className="catering__note">Cargando catalogo…</p>}
        {!loading && error && <p className="event-edit-modal__error">{error}</p>}

        {!loading && !error && sinCateringHabilitado && (
          <ServiceEmptyState
            title="Este evento no tiene catering"
            message="El organizador no habilitó el servicio de catering para este evento."
          />
        )}

        {!loading && !error && !sinCateringHabilitado && itemsFiltrados.length === 0 && (
          <ServiceEmptyState
            title="Todavía no hay catering cargado"
            message={eventoSeleccionado
              ? 'Este evento aún no tiene opciones de catering.'
              : 'Cuando se carguen opciones de catering van a aparecer acá.'}
          />
        )}

        {!loading && !error && !sinCateringHabilitado && itemsFiltrados.length > 0 && (
          <div className="catering__grid">
            {itemsFiltrados.map((item) => (
              <article
                key={item.id}
                className={`catering__card${item.activo ? '' : ' catering__card--inactive'}`}
              >
                <div className="catering__card-media">
                  <img
                    src={cateringImageFor(item.categoria)}
                    alt={item.categoria || 'Catering'}
                    loading="lazy"
                  />
                </div>
                <span className="catering__tag">{item.categoria}</span>
                <h3 className="catering__name">{item.nombre}</h3>
                <p className="catering__desc">{item.descripcion || 'Sin descripcion'}</p>
                {(() => {
                  const ev = eventos.find((e) => String(e.id) === String(item.evento_id))
                  return ev ? <p className="catering__event" style={{ fontSize: 12, color: 'var(--text-soft)', margin: '4px 0' }}>Evento: {ev.nombre}</p> : null
                })()}
                <p className="catering__price">{formatPrecio(item.precio)}</p>
                {!item.activo && <span className="catering__off">Inactivo</span>}
                <div className="catering__actions">
                  <button
                    type="button"
                    className="event-edit-btn"
                    onClick={() => setSelectedQrItem(item)}
                  >
                    Ver QR
                  </button>
                  <button
                    type="button"
                    className="event-edit-btn"
                    onClick={() => setCheckoutItem(item)}
                  >
                    Pagar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      )}

      {selectedQrItem && (
        <CateringQrModal
          item={selectedQrItem}
          canValidate={canValidate}
          onClose={() => setSelectedQrItem(null)}
          onValidated={() => setCelebrate(true)}
        />
      )}
      {checkoutItem && (
        <CheckoutModal
          open={true}
          onClose={() => setCheckoutItem(null)}
          item={{ nombre: checkoutItem.nombre, precio: checkoutItem.precio }}
          onPay={() => crearPagoCatering(checkoutItem.id)}
        />
      )}
    </main>
  )
}
