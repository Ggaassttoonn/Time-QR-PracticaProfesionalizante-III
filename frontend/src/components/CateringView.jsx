// =============================================================================
// ARCHIVO: frontend/src/components/CateringView.jsx
// FUNCION: Vista de Catering (/catering). Permite a organizadores/admins crear
// y editar menus por evento, a participantes contratarlos con Mercado Pago y
// al personal validar los QRs de consumicion.
// =============================================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import AdminNav from './AdminNav'
import Confetti from './Confetti'
import { listCatering, listEventos, fetchBilletera, fetchCateringQr, validarCateringQr, crearPagoCatering, createCatering, updateCatering, deleteCatering } from '../api/client'
import CheckoutModal from './CheckoutModal'
import { cateringImageFor } from './cateringImages'
import ServiceEmptyState from './ServiceEmptyState'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'

// Consulta del catalogo (sin setState: el componente aplica el resultado).
async function cargarDatosCatalogo(user) {
  const [cateringRes, eventosRes, billeteraRes] = await Promise.all([
    listCatering(),
    listEventos(),
    fetchBilletera().catch(() => null),
  ])
  const eventosConTicket = billeteraRes
    ? Array.isArray(billeteraRes.eventosConTicket)
      ? billeteraRes.eventosConTicket.map(String)
      : (billeteraRes.tarjetas?.entradas || []).map((e) => String(e.eventoId)).filter(Boolean)
    : null
  const evs = eventosRes.eventos || []
  return {
    items: cateringRes.catering,
    eventosConTicket,
    eventos:
      user?.rol === 'organizer'
        ? evs.filter((ev) => String(ev.organizador_id ?? ev.organizadorId ?? ev.ownerId) === String(user.id))
        : evs,
  }
}

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Mis Tickets', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const formatPrecio = (precio) =>
  `$ ${Number(precio ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

const formatFechaEvento = (fechaHora) => {
  const d = fechaHora ? new Date(fechaHora) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return d
    .toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '')
}

function CateringQrModal({ item, eventoNombre, canValidate, onClose, onValidated }) {
  const [qrData, setQrData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [validating, setValidating] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    // El modal se monta con key={item.id}: el estado inicial ya es loading.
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
        {(qrData?.eventName || eventoNombre) && (
          <p className="event-edit-modal__event">
            Evento: <b>{qrData?.eventName || eventoNombre}</b>
          </p>
        )}
        <p className="event-edit-modal__name">{formatPrecio(item.precio)}</p>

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

export default function CateringView({ user, onLogout, theme, onNavigate }) {
  const pathname = window.location.pathname
  const paramsVolver = new URLSearchParams(window.location.search)
  const eventoIdVolver = paramsVolver.get('evento') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('timeqr_evento_sel') || '') : '')
  const mostrarVolver = paramsVolver.get('volver') === '1' || Boolean(eventoIdVolver)
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Mis Tickets' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const [items, setItems] = useState([])
  const [eventos, setEventos] = useState([])
  const [eventoId, setEventoId] = useState(eventoIdVolver)
  useEffect(() => {
    if (eventoId) try { localStorage.setItem('timeqr_evento_sel', eventoId) } catch {}
  }, [eventoId])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedQrItem, setSelectedQrItem] = useState(null)
  const [checkoutItem, setCheckoutItem] = useState(null)
  const [celebrate, setCelebrate] = useState(false)

  const canValidate = user?.rol === 'admin' || user?.rol === 'organizer' || user?.rol === 'staff'
  const canManage = user?.rol === 'admin' || user?.rol === 'organizer'
  const [showAdd, setShowAdd] = useState(false)
  const fileInputRef = useRef(null)
  const [editingCatering, setEditingCatering] = useState(null)
  const [detailItem, setDetailItem] = useState(null)
  const [eventosConTicket, setEventosConTicket] = useState([])
  const [addForm, setAddForm] = useState({ categoria: '', nombre: '', descripcion: '', precio: '', imagen_url: '' })
  const [addBusy, setAddBusy] = useState(false)

  const aplicarCatalogo = useCallback((datos) => {
    setItems(datos.items)
    if (datos.eventosConTicket) setEventosConTicket(datos.eventosConTicket)
    setEventos(datos.eventos)
  }, [])

  // Carga inicial: el resultado se aplica en el callback asincrono del efecto.
  useEffect(() => {
    let alive = true
    cargarDatosCatalogo(user)
      .then((datos) => {
        if (alive) aplicarCatalogo(datos)
      })
      .catch((err) => {
        if (alive) setError(err.message || 'No se pudo cargar el catalogo')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [user, aplicarCatalogo])

  // Recarga a demanda (tras crear, editar o eliminar).
  const load = useCallback(async () => {
    setError('')
    try {
      aplicarCatalogo(await cargarDatosCatalogo(user))
    } catch (err) {
      setError(err.message || 'No se pudo cargar el catalogo')
    } finally {
      setLoading(false)
    }
  }, [user, aplicarCatalogo])



  const eventoSeleccionado = eventos.find((ev) => String(ev.id) === String(eventoId)) || null
  const nombreEventoDe = (item) => {
    const ev = eventos.find((e) => String(e.id) === String(item?.evento_id))
    return ev?.nombre || eventoSeleccionado?.nombre || ''
  }
  const tieneTicketDe = (evId) => {
    if (canManage) return true
    const targetId = evId || eventoId
    if (!targetId) return false
    return eventosConTicket.includes(String(targetId))
  }
  const irAComprarTicket = (evId) => {
    const targetId = evId || eventoId
    const path = targetId ? `/dashboard?evento=${encodeURIComponent(targetId)}` : '/dashboard#eventos'
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

  function openEditCatering(item) {
    setEditingCatering(item)
    setAddForm({
      categoria: item.categoria || '',
      nombre: item.nombre || '',
      descripcion: item.descripcion || '',
      precio: String(item.precio ?? ''),
      imagen_url: item.imagen_url || '',
    })
    setShowAdd(true)
  }

  async function handleAddCatering(e) {
    e.preventDefault()
    if (!eventoId) {
      alert('Seleccioná un evento primero')
      return
    }
    if (!addForm.categoria.trim() || !addForm.nombre.trim()) return
    setAddBusy(true)
    try {
      const payload = {
        categoria: addForm.categoria.trim(),
        nombre: addForm.nombre.trim(),
        descripcion: addForm.descripcion.trim() || null,
        precio: Number(addForm.precio || 0),
        activo: true,
        imagen_url: addForm.imagen_url.trim() || null,
      }
      if (editingCatering) {
        await updateCatering(editingCatering.id, payload)
      } else {
        await createCatering(eventoId, payload)
      }
      setShowAdd(false)
      setEditingCatering(null)
      setAddForm({ categoria: '', nombre: '', descripcion: '', precio: '', imagen_url: '' })
      await load()
    } catch (err) {
      alert(err.message || 'No se pudo agregar')
    } finally {
      setAddBusy(false)
    }
  }
  const sinCateringHabilitado = Boolean(eventoSeleccionado) && !eventoSeleccionado.tiene_catering
  const itemsFiltrados = eventoId
    ? items.filter((item) => String(item.evento_id) === String(eventoId))
    : []

  const stats = [
    { label: 'Productos', value: String(itemsFiltrados.length) },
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
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button">
                {theme.isDark ? '☀️ Claro' : '🌙 Oscuro'}
              </button>
            )}

            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </>
        }
      />

            {!mostrarVolver && (
              <>
                <div style={{ position: "fixed", top: 80, left: 0, width: "100vw", height: "calc(100vh - 80px)", backgroundColor: "#000", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
                  <video src="/videos/disco-square.mp4" autoPlay loop muted playsInline style={{ height: "147vh", width: "auto", objectFit: "contain" }} />
                </div>
                <div className="service-video-overlay">
                  <p className="service-video-overlay__code">404</p>
                  <p className="service-video-overlay__title">Elija un evento</p>

                </div>

              </>
            )}


      {mostrarVolver && (
      <section className="catering catering--page" aria-label="Catalogo de catering" style={{ position: 'relative', zIndex: 2 }}>

         {eventoId && eventoSeleccionado && (
           <div style={{ position: "fixed", top: 80, left: 0, right: 0, textAlign: "center", zIndex: 2, margin: "12px 0" }}>
             <button type="button" className="btn-glass" style={{ padding: "10px 24px", fontSize: 16, fontWeight: 700 }} onClick={() => { try { localStorage.removeItem('timeqr_evento_sel') } catch {}; setEventoId(''); if (onNavigate) onNavigate('/dashboard'); else window.location.assign('/dashboard') }}>
               Cambiar evento
             </button>
           </div>
         )}

        <div className="catering__head">
          <h2 className="catering__title">Catering</h2>
          <p className="catering__event">
            <span className="catering__event-label">Evento</span>
            <strong className="catering__event-name">
              {eventoSeleccionado?.nombre || 'Ninguno seleccionado'}
            </strong>
            {eventoSeleccionado?.fecha_hora && (
              <span className="catering__event-meta">
                {formatFechaEvento(eventoSeleccionado.fecha_hora)}
                {eventoSeleccionado.lugar ? ` · ${eventoSeleccionado.lugar}` : ''}
              </span>
            )}
          </p>
          <p className="catering__sub">
            {eventoSeleccionado
              ? 'Estas opciones de catering pertenecen al evento seleccionado y cada producto tiene su QR de consumo.'
              : 'Seleccioná un evento para ver su catering.'}
          </p>
        </div>




        <div className="catering__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="catering__stat">
              <p className="catering__stat-value">{stat.value}</p>
              <p className="catering__stat-label">{stat.label}</p>
            </div>
          ))}
        </div>



        {canManage && (
          <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0 1.5rem' }}>
            <button className="btn-glass" onClick={() => setShowAdd(true)} style={{ padding: '10px 24px', fontSize: 16, fontWeight: 700 }}>
              + Agregar catering
            </button>
          </div>
        )}
        {user?.rol === 'admin' && !loading && eventos.length > 0 && (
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

        {mostrarVolver && !loading && !error && !sinCateringHabilitado && itemsFiltrados.length === 0 && (
          <ServiceEmptyState
            title="Todavía no hay catering cargado"
            message={eventoSeleccionado
              ? 'Este evento aún no tiene opciones de catering.'
              : 'Seleccioná un evento para ver su catering.'}
          />
        )}

        {!loading && !error && !canManage && eventoId && !sinCateringHabilitado && !tieneTicketDe(eventoId) && (
          <div
            style={{
              maxWidth: 640,
              margin: '0 auto 1.5rem',
              padding: '14px 18px',
              borderRadius: 14,
              background: 'rgba(231, 76, 60, 0.14)',
              border: '1px solid rgba(231, 76, 60, 0.45)',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, color: '#ffb4ab' }}>
              Para pagar opciones de catering, primero debés comprar el ticket del evento.
            </p>
            <button
              type="button"
              className="confirm-btn"
              style={{ padding: '8px 18px', fontSize: 13 }}
              onClick={() => irAComprarTicket(eventoId)}
            >
              Comprar ticket del evento
            </button>
          </div>
        )}

        {!loading && !error && !sinCateringHabilitado && itemsFiltrados.length > 0 && (
          <div className="catering__grid">
            {itemsFiltrados.map((item) => (
              <article
                key={item.id}
                className={`catering__card${item.activo ? '' : ' catering__card--inactive'}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => (canManage ? openEditCatering(item) : setDetailItem(item))}
              >
                <div className="catering__card-media">
                  <img
                    src={item.imagen_url || cateringImageFor(item.categoria)}
                    alt={item.categoria || 'Catering'}
                    loading="lazy"
                  />
                </div>
                <span className="catering__tag">{item.categoria}</span>
                <h3 className="catering__name">{item.nombre}</h3>
                <p className="catering__desc">{item.descripcion || 'Sin descripcion'}</p>

                <p className="catering__price">{formatPrecio(item.precio)}</p>
                {!item.activo && <span className="catering__off">Inactivo</span>}
                {canManage && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    {user?.rol === 'admin' && (
                      <button
                        type="button"
                        className="confirm-btn"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={(e) => { e.stopPropagation(); setCheckoutItem(item) }}
                      >
                        Obtener gratis
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-glass"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={(e) => { e.stopPropagation(); if (confirm('Eliminar este producto?')) deleteCatering(item.id).then(() => load()) }}
                    >
                      Eliminar
                    </button>
                  </div>
                )}

              </article>
            ))}
          </div>
        )}
      </section>
      )}

      {selectedQrItem && (
        <CateringQrModal
          key={selectedQrItem.id}
          item={selectedQrItem}
          eventoNombre={nombreEventoDe(selectedQrItem)}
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
      {detailItem && (
        <div className="event-edit-modal" role="dialog" aria-modal="true">
          <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 420 }}>
            <button type="button" className="event-edit-modal__close" onClick={() => setDetailItem(null)}>✕</button>
            <img src={detailItem.imagen_url || cateringImageFor(detailItem.categoria)} alt={detailItem.nombre} style={{ width: '100%', borderRadius: 12, marginBottom: 12 }} />
            <h3 className="event-edit-modal__title">{detailItem.nombre}</h3>
            {nombreEventoDe(detailItem) && (
              <p className="event-edit-modal__event">
                Evento: <b>{nombreEventoDe(detailItem)}</b>
              </p>
            )}
            <p className="event-edit-modal__name">{formatPrecio(detailItem.precio)}</p>
            {!tieneTicketDe(detailItem.evento_id) && (
              <p className="event-edit-modal__error" style={{ marginTop: 8, marginBottom: 12 }}>
                Primero debés comprar el ticket del evento antes de pagar catering.
              </p>
            )}
            <div className="event-edit-modal__actions" style={{ justifyContent: 'center' }}>
              {tieneTicketDe(detailItem.evento_id) ? (
                <button type="button" className="confirm-btn" onClick={() => { setCheckoutItem(detailItem); setDetailItem(null) }}>
                  {user?.rol === 'admin' ? 'Obtener gratis' : 'Pagar'}
                </button>
              ) : (
                <button
                  type="button"
                  className="confirm-btn"
                  onClick={() => {
                    const evId = detailItem.evento_id
                    setDetailItem(null)
                    irAComprarTicket(evId)
                  }}
                >
                  Comprar ticket del evento
                </button>
              )}
              <button type="button" className="cancel-btn" onClick={() => setDetailItem(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      {showAdd && (
        <div className="event-edit-modal" role="dialog" aria-modal="true">
          <div className="event-edit-modal__card">
            <button type="button" className="event-edit-modal__close" onClick={() => { setShowAdd(false); setEditingCatering(null); setAddForm({ categoria: '', nombre: '', descripcion: '', precio: '', imagen_url: '' }) }}>✕</button>
            <h3 className="event-edit-modal__title">{editingCatering ? 'Editar catering' : 'Agregar catering'}</h3>
            {(editingCatering ? nombreEventoDe(editingCatering) : eventoSeleccionado?.nombre) && (
              <p className="event-edit-modal__event">
                Evento: <b>{editingCatering ? nombreEventoDe(editingCatering) : eventoSeleccionado?.nombre}</b>
              </p>
            )}
            <form onSubmit={handleAddCatering} style={{ display: 'grid', gap: 8 }}>
              <label className="event-form-label">Categoría
                <input className="event-form-input" value={addForm.categoria} onChange={(e) => setAddForm((p) => ({ ...p, categoria: e.target.value }))} />
              </label>
              <label className="event-form-label">Nombre
                <input className="event-form-input" value={addForm.nombre} onChange={(e) => setAddForm((p) => ({ ...p, nombre: e.target.value }))} />
              </label>
              <label className="event-form-label">Descripción
                <textarea className="event-form-input" value={addForm.descripcion} onChange={(e) => setAddForm((p) => ({ ...p, descripcion: e.target.value }))} />
              </label>
              <label className="event-form-label">Precio
                <input className="event-form-input" type="number" value={addForm.precio} onChange={(e) => setAddForm((p) => ({ ...p, precio: e.target.value }))} />
              </label>
              <label className="event-form-label">URL de imagen (icono)
                <input className="event-form-input" value={addForm.imagen_url} onChange={(e) => setAddForm((p) => ({ ...p, imagen_url: e.target.value }))} placeholder="https://..." />
              </label>
              <div className="event-form-label">
                O subir imagen desde tu equipo
                <div style={{ marginTop: 6 }}>
                  <button type="button" className="btn-glass" onClick={() => fileInputRef.current?.click()}>
                    Seleccionar imagen
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      const reader = new FileReader()
                      reader.onload = () => setAddForm((p) => ({ ...p, imagen_url: String(reader.result || '') }))
                      reader.readAsDataURL(f)
                    }}
                  />
                </div>
              </div>
              <div className="event-edit-modal__actions">
                <button type="submit" className="confirm-btn" disabled={addBusy}>{addBusy ? 'Guardando…' : 'Guardar'}</button>
                <button type="button" className="cancel-btn" onClick={() => setShowAdd(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
