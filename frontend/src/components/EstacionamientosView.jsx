import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import AdminNav from './AdminNav'
import CheckoutModal from './CheckoutModal'
import Confetti from './Confetti'
import ServiceEmptyState from './ServiceEmptyState'
import {
  listEstacionamientos,
  listEstacionamientosByEvento,
  listEventos,
  createEstacionamiento,
  updateEstacionamiento,
  deleteEstacionamiento,
  fetchEstacionamientoQr,
  validarEstacionamientoQr,
  crearPagoLugarEstacionamiento,
} from '../api/client'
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

const STORAGE_KEY = 'timeqr_estacionamientos'
const EMPTY_FORM = { nombre: '', lugar: '', capacidad: '', precio: '', estado: 'disponible' }

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function loadInitial() {
  const SEED = [
    { id: 'playa-norte', nombre: 'Playa Norte', lugar: 'Av. Principal 123', capacidad: 120, ocupados: 35, precio: 2500, estado: 'disponible' },
    { id: 'playa-sur', nombre: 'Playa Sur — VIP', lugar: 'Calle Secundaria 456', capacidad: 60, ocupados: 60, precio: 4000, estado: 'lleno' },
    { id: 'subsuelo', nombre: 'Subsuelo Cubierto', lugar: 'Mismo predio · Nivel -1', capacidad: 80, ocupados: 12, precio: 3000, estado: 'disponible' },
  ]
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // almacenamiento corrupto: se cae al seed
  }
  return SEED
}

function EstacionamientoQrModal({ item, canValidate, onClose, onUpdated }) {
  const [qrData, setQrData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let alive = true
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)

    const fallback = async () => {
      const url = `${window.location.origin}/estacionamientos/${item.id}`
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })
      if (alive) {
        setQrData({
          estacionamiento: item,
          libres: Math.max(Number(item.capacidad || 0) - Number(item.ocupados || 0), 0),
          url,
          qrDataUrl,
        })
      }
    }

    if (UUID_REGEX.test(String(item.id))) {
      fetchEstacionamientoQr(item.id)
        .then((res) => {
          if (alive) setQrData(res)
        })
        .catch(fallback)
        .finally(() => {
          if (alive) setLoading(false)
        })
    } else {
      fallback().finally(() => {
        if (alive) setLoading(false)
      })
    }

    return () => {
      alive = false
    }
  }, [item])

  async function handleValidarAccion(accion) {
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      if (UUID_REGEX.test(String(item.id))) {
        const res = await validarEstacionamientoQr(item.id, accion)
        setQrData((prev) =>
          prev
            ? {
                ...prev,
                estacionamiento: res.estacionamiento,
                libres: res.libres,
              }
            : prev,
        )
        setFeedback(`QR ${accion} registrado · Libres: ${res.libres}`)
        onUpdated?.(res.estacionamiento)
      } else {
        // Modo local fallback
        const cap = Number(item.capacidad || 0)
        const cur = Number(qrData?.estacionamiento?.ocupados ?? item.ocupados ?? 0)
        if (accion === 'ingreso' && cur >= cap) {
          throw new Error('La playa ya alcanzó su capacidad máxima')
        }
        const nextOcupados = accion === 'ingreso' ? Math.min(cap, cur + 1) : Math.max(0, cur - 1)
        const nextEstado = nextOcupados >= cap ? 'lleno' : 'disponible'
        const updated = { ...item, ocupados: nextOcupados, estado: nextEstado }
        const libres = Math.max(cap - nextOcupados, 0)
        setQrData((prev) => (prev ? { ...prev, estacionamiento: updated, libres } : prev))
        setFeedback(`QR ${accion} registrado · Libres: ${libres}`)
        onUpdated?.(updated)
      }
    } catch (err) {
      setError(err.message || 'No se pudo validar el QR de estacionamiento')
    } finally {
      setBusy(false)
    }
  }

  const currentEst = qrData?.estacionamiento ?? item
  const libres =
    qrData?.libres ?? Math.max(Number(currentEst.capacidad || 0) - Number(currentEst.ocupados || 0), 0)

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`QR de ${currentEst.nombre}`}>
      <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 420 }}>
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <span className="catering__tag" style={{ display: 'inline-block', marginBottom: 8 }}>
          {currentEst.estado}
        </span>
        <h3 className="event-edit-modal__title">{currentEst.nombre}</h3>
        <p className="event-edit-modal__name">
          {currentEst.lugar} · Libres: <b>{libres}</b> / {currentEst.capacidad}
        </p>

        <div style={{ display: 'grid', placeItems: 'center', margin: '14px 0' }}>
          <div className="qr-box glow strong" style={{ width: 230, height: 230 }}>
            {loading || !qrData?.qrDataUrl ? (
              <span style={{ color: '#22302b' }}>Generando QR…</span>
            ) : (
              <>
                <img src={qrData.qrDataUrl} alt={`QR de ${currentEst.nombre}`} />
                <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                <span className="qr-scanline" aria-hidden="true" />
              </>
            )}
          </div>
        </div>

        {qrData?.url && (
          <p style={{ fontSize: 12, color: 'var(--text-soft)', wordBreak: 'break-all' }}>{qrData.url}</p>
        )}

        {feedback && <p style={{ color: 'var(--ok)', fontSize: 13, fontWeight: 600 }}>{feedback}</p>}
        {error && <p className="event-edit-modal__error">{error}</p>}

        {canValidate && (
          <div className="event-edit-modal__actions" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="confirm-btn"
              disabled={busy || currentEst.estado === 'cerrado'}
              onClick={() => handleValidarAccion('ingreso')}
            >
              Registrar ingreso QR
            </button>
            <button
              type="button"
              className="cancel-btn"
              disabled={busy || Number(currentEst.ocupados || 0) <= 0}
              onClick={() => handleValidarAccion('egreso')}
            >
              Registrar egreso QR
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function EstacionamientosView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Billetera' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const paramsVolver = new URLSearchParams(window.location.search)
  const eventoIdVolver = paramsVolver.get('evento') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('timeqr_evento_sel') || '') : '')
  const mostrarVolver = paramsVolver.get('volver') === '1' || Boolean(eventoIdVolver)
  const [items, setItems] = useState(loadInitial)
  const canManage = user?.rol === 'admin' || user?.rol === 'organizer'
  const [showAddEst, setShowAddEst] = useState(false)
  const [addEstForm, setAddEstForm] = useState({ ...EMPTY_FORM, evento_id: '' })
  const [addEstBusy, setAddEstBusy] = useState(false)
  const [eventos, setEventos] = useState([])
  const [eventoId, setEventoId] = useState(eventoIdVolver)
  useEffect(() => {
    if (eventoId) try { localStorage.setItem('timeqr_evento_sel', eventoId) } catch {}
  }, [eventoId])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [selectedQrPlaya, setSelectedQrPlaya] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [heroImage, setHeroImage] = useState(() => {
    try { return localStorage.getItem('estacionamiento_hero_image') || '/estacionamientos/estacionamiento.jpg' } catch { return '/estacionamientos/estacionamiento.jpg' }
  })
  const fileInputRef = useRef(null)
  const [zonas, setZonas] = useState(() => {
    try {
      const raw = localStorage.getItem('estacionamiento_zonas')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) return parsed
      }
    } catch { /* ignore */ }
    return [
      { id: 'z1', x: 18, y: 28, ocupado: false },
      { id: 'z2', x: 34, y: 28, ocupado: true },
      { id: 'z3', x: 50, y: 28, ocupado: false },
      { id: 'z4', x: 66, y: 28, ocupado: false },
      { id: 'z5', x: 82, y: 28, ocupado: true },
      { id: 'z6', x: 18, y: 62, ocupado: false },
      { id: 'z7', x: 34, y: 62, ocupado: false },
      { id: 'z8', x: 50, y: 62, ocupado: true },
      { id: 'z9', x: 66, y: 62, ocupado: false },
      { id: 'z10', x: 82, y: 62, ocupado: false },
    ]
  })
  const [dragging, setDragging] = useState(null)
  const [didDrag, setDidDrag] = useState(false)
  const [selectedSpot, setSelectedSpot] = useState(null)
  const [rentSpot, setRentSpot] = useState(null)
  const [rentPrice, setRentPrice] = useState(() => {
    try { return Number(localStorage.getItem('estacionamiento_rent_price') || 2500) } catch { return 2500 }
  })
  const [rentPriceInput, setRentPriceInput] = useState(() => {
    try { return String(localStorage.getItem('estacionamiento_rent_price') || 2500) } catch { return '2500' }
  })
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [refundMsg, setRefundMsg] = useState('')
  const [qrPaySpot, setQrPaySpot] = useState(null)
  const [qrPayDataUrl, setQrPayDataUrl] = useState('')
  const heroRef = useRef(null)
  useEffect(() => {
    try { localStorage.setItem('estacionamiento_hero_image', heroImage) } catch { /* ignore */ }
  }, [heroImage])

  useEffect(() => {
    try { localStorage.setItem('estacionamiento_zonas', JSON.stringify(zonas)) } catch { /* ignore */ }
  }, [zonas])
  useEffect(() => {
    try { localStorage.setItem('estacionamiento_rent_price', String(rentPrice)) } catch { /* ignore */ }
  }, [rentPrice])

  function handleImageChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setHeroImage(String(reader.result))
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function addZona() {
    setZonas((prev) => [...prev, { id: `z-${Date.now()}`, x: 50, y: 50, ocupado: false }])
  }
  function removeZona() {
    setZonas((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev))
  }
  function ordenarZonas() {
    const snap = 5
    setZonas((prev) =>
      prev.map((z) => ({
        ...z,
        x: Math.round(z.x / snap) * snap,
        y: Math.round(z.y / snap) * snap,
      })),
    )
  }

  useEffect(() => {
    if (!qrPaySpot) { setQrPayDataUrl(''); return }
    let alive = true
    QRCode.toDataURL(`pago:${qrPaySpot}`, { width: 200, margin: 1 }).then((url) => {
      if (alive) setQrPayDataUrl(url)
    })
    return () => { alive = false }
  }, [qrPaySpot])

  function toggleZona(id) {
    if (didDrag) return
    const isAdmin = user?.rol === 'admin' || user?.rol === 'organizer'
    if (isAdmin) {
      setZonas((prev) => prev.map((z) => (z.id === id ? { ...z, ocupado: !z.ocupado } : z)))
      return
    }
    const target = zonas.find((z) => z.id === id)
    if (!target || target.ocupado) return
    setRentSpot(id)
    setCheckoutOpen(true)
  }
  function openCheckout() {
    if (!rentSpot) return
    setCheckoutOpen(true)
  }
  function cancelRental() {
    if (!selectedSpot) return
    setZonas((prev) => prev.map((z) => (z.id === selectedSpot ? { ...z, ocupado: false } : z)))
    setSelectedSpot(null)
    setRefundMsg('Alquiler cancelado. Reembolso procesado.')
    setTimeout(() => setRefundMsg(''), 4000)
  }

  function payCheckout() {
    if (!rentSpot) return
    setZonas((prev) => prev.map((z) => {
      if (z.id === rentSpot) return { ...z, ocupado: true }
      if (z.id === selectedSpot) return { ...z, ocupado: false }
      return z
    }))
    setSelectedSpot(rentSpot)
    setRentSpot(null)
    setCheckoutOpen(false)
  }
  function startDrag(e, id) {
    const isAdmin = user?.rol === 'admin' || user?.rol === 'organizer'
    if (!isAdmin) return
    e.preventDefault()
    e.stopPropagation()
    setDragging(id)
  }
  useEffect(() => {
    if (!dragging) return
    function onMove(ev) {
      const rect = heroRef.current?.getBoundingClientRect()
      if (!rect) return
      setDidDrag(true)
      let x = ((ev.clientX - rect.left) / rect.width) * 100
      let y = ((ev.clientY - rect.top) / rect.height) * 100
      x = Math.max(0, Math.min(100, x))
      y = Math.max(0, Math.min(100, y))
      setZonas((prev) => {
        const others = prev.filter((z) => z.id !== dragging)
        // Evitar que un boton quede exactamente arriba de otro, sin empujar de mas
        const snap = 2
        let tries = 0
        while (tries < 5 && others.some((o) => Math.abs(o.x - x) < snap && Math.abs(o.y - y) < snap)) {
          x = Math.min(100, x + snap)
          tries++
        }
        return prev.map((z) =>
          z.id === dragging ? { ...z, x, y } : z,
        )
      })
    }
    function onUp() {
      setDragging(null)
      setTimeout(() => setDidDrag(false), 100)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [dragging])

  const canValidate = user?.rol === 'admin' || user?.rol === 'organizer' || user?.rol === 'staff'

  const fetchFromBackend = useCallback(async () => {
    try {
      const res = eventoIdVolver
        ? await listEstacionamientosByEvento(eventoIdVolver)
        : await listEstacionamientos()
      const data = res?.estacionamientos ?? res
      if (Array.isArray(data) && data.length > 0) {
        setItems(data)
      }
    } catch {
      // mantiene el estado local
    }
    try {
      const res = await listEventos()
      const evs = res.eventos || []
      setEventos(
        user?.rol === 'organizer'
          ? evs.filter((ev) => String(ev.organizador_id ?? ev.organizadorId ?? ev.ownerId) === String(user.id))
          : evs,
      )
    } catch {
      // mantiene el estado local
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    fetchFromBackend()
  }, [fetchFromBackend])

  const eventoSeleccionado = eventos.find((ev) => ev.id === eventoId) || null
  const sinEstacionamientoHabilitado = Boolean(eventoSeleccionado) && !eventoSeleccionado.tiene_estacionamiento
  const requiereSeleccion = eventos.length > 0 && !eventoId

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // almacenamiento no disponible, se ignora
    }
  }, [items])

  async function handleAddEstacionamiento(e) {
    e.preventDefault()
    const eventoSeleccionadoId = addEstForm.evento_id || eventoId
    if (!eventoSeleccionadoId) {
      alert('Seleccioná un evento')
      return
    }
    if (!addEstForm.capacidad) return
    const ev = eventos.find((x) => String(x.id) === String(eventoSeleccionadoId))
    setAddEstBusy(true)
    try {
      const payload = {
        nombre: ev ? `Estacionamiento ${ev.nombre}` : 'Estacionamiento',
        lugar: ev?.lugar || ev?.direccion || 'Evento',
        capacidad: Number(addEstForm.capacidad),
        precio: Number(addEstForm.precio || 0),
        estado: addEstForm.estado,
        evento_id: eventoSeleccionadoId,
      }
      const { estacionamiento } = await createEstacionamiento(payload)
      setItems((prev) => [estacionamiento, ...prev])
      setShowAddEst(false)
      setAddEstForm(EMPTY_FORM)
    } catch (err) {
      alert(err.message || 'No se pudo agregar')
    } finally {
      setAddEstBusy(false)
    }
  }

  const filtered = useMemo(() => {
    if (!eventoId) return []
    const q = query.trim().toLowerCase()
    if (!q) return items.filter((i) => String(i.evento_id) === String(eventoId))
    return items.filter((i) =>
      String(i.evento_id) === String(eventoId) &&
      `${i.nombre} ${i.lugar} ${i.estado}`.toLowerCase().includes(q),
    )
  }, [items, query, eventoId])

  const totalCapacidad = zonas.length
  const totalOcupados = zonas.filter((z) => z.ocupado).length
  const totalLibres = zonas.filter((z) => !z.ocupado).length
  const estadoGeneral = totalLibres === 0 ? 'lleno' : totalOcupados === 0 ? 'disponible' : 'disponible'

  const stats = [
    { label: 'Capacidad', value: String(totalCapacidad) },
    { label: 'Ocupados', value: String(totalOcupados) },
    { label: 'Disponibles', value: String(totalLibres) },
  ]

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.nombre.trim() || !form.lugar.trim() || !form.capacidad) return
    const payload = {
      nombre: form.nombre.trim(),
      lugar: form.lugar.trim(),
      capacidad: Number(form.capacidad),
      precio: Number(form.precio || 0),
      estado: form.estado,
      ...(eventoIdVolver ? { evento_id: eventoIdVolver } : {}),
    }
    if (editingId) {
      if (UUID_REGEX.test(String(editingId))) {
        try {
          const { estacionamiento } = await updateEstacionamiento(editingId, payload)
          setItems((prev) => prev.map((i) => (i.id === editingId ? estacionamiento : i)))
          setEditingId(null)
          setForm(EMPTY_FORM)
          return
        } catch {
          // fallback local
        }
      }
      setItems((prev) =>
        prev.map((i) => (i.id === editingId ? { ...i, ...payload } : i)),
      )
      setEditingId(null)
    } else {
      try {
        const { estacionamiento } = await createEstacionamiento(payload)
        setItems((prev) => [estacionamiento, ...prev])
        setForm(EMPTY_FORM)
        return
      } catch {
        setItems((prev) => [
          ...prev,
          {
            id: `playa-${Date.now()}`,
            ...payload,
            ocupados: 0,
          },
        ])
      }
    }
    setForm(EMPTY_FORM)
  }

  function handleEdit(item) {
    setEditingId(item.id)
    setForm({
      nombre: item.nombre,
      lugar: item.lugar,
      capacidad: String(item.capacidad),
      precio: String(item.precio ?? ''),
      estado: item.estado,
    })
  }

  async function handleDelete(id) {
    if (UUID_REGEX.test(String(id))) {
      try {
        await deleteEstacionamiento(id)
      } catch {
        // continuar con borrado local
      }
    }
    setItems((prev) => prev.filter((i) => i.id !== id))
    if (editingId === id) {
      setEditingId(null)
      setForm(EMPTY_FORM)
    }
  }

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
      <section className="catering catering--page" aria-label="Estacionamientos" style={{ position: 'relative', zIndex: 2 }}>

         {eventoId && eventoSeleccionado && (
           <div style={{ position: "fixed", top: 80, left: 0, right: 0, textAlign: "center", zIndex: 2, margin: "12px 0" }}>
             <button type="button" className="btn-glass" style={{ padding: "10px 24px", fontSize: 16, fontWeight: 700 }} onClick={() => { try { localStorage.removeItem('timeqr_evento_sel') } catch {}; setEventoId(''); if (onNavigate) onNavigate('/dashboard'); else window.location.assign('/dashboard') }}>
               Cambiar evento
             </button>
           </div>
         )}

        <div className="catering__head">
          <h2 className="catering__title">Estacionamientos</h2>
          <p className="catering__sub">Gestión de playas, cupos por evento y control de ingreso/egreso por QR</p>
        </div>






        {user?.rol === 'admin' && eventos.length > 0 && (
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
        {user?.rol === 'admin' && eventoId && eventoSeleccionado && (
          <p className="catering__note" style={{ fontWeight: 600, textAlign: "center", position: "fixed", top: 80, left: 0, right: 0, zIndex: 2, margin: 0, padding: "12px 0" }}>
            Evento seleccionado: {eventoSeleccionado.nombre}
          </p>
        )}

        {requiereSeleccion && (
          <p className="catering__note">
            Selecciona un evento para ver su estacionamiento.
          </p>
        )}

        {!requiereSeleccion && sinEstacionamientoHabilitado && (
          <ServiceEmptyState
            title="Este evento no tiene estacionamiento"
            message="El organizador no habilitó el estacionamiento para este evento."
          />
        )}

        {mostrarVolver && !requiereSeleccion && !sinEstacionamientoHabilitado && (
        <>
        <div className="estacionamiento__hero" style={{ position: 'relative' }} ref={heroRef}>
          <img src={heroImage} alt="Estacionamientos" draggable={false} style={{ userSelect: 'none', pointerEvents: 'none' }} />
          {(user?.rol === 'admin' || user?.rol === 'organizer') && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ position: 'absolute', top: 8, right: 8, padding: '6px 10px', borderRadius: 8, border: 'none', background: 'rgba(0,0,0,0.6)', color: '#fff', cursor: 'pointer', fontSize: 12 }}
              >
                Cambiar imagen
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />
            </>
          )}
          {zonas.map((z) => (
            <button
              key={z.id}
              type="button"
              onMouseDown={(e) => startDrag(e, z.id)}
              onClick={() => toggleZona(z.id)}
              title={z.ocupado ? 'Ocupado - click para liberar' : 'Libre - click para ocupar'}
              style={{
                position: 'absolute',
                left: `${z.x}%`,
                top: `${z.y}%`,
                width: 26,
                height: 26,
                borderRadius: '50%',
                background: z.ocupado ? '#e74c3c' : '#2ecc71',
                border: '2px solid #fff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
                cursor: dragging === z.id ? 'grabbing' : 'grab',
                transform: 'translate(-50%, -50%)',
                padding: 0,
              }}
              aria-label={z.ocupado ? 'Ocupado' : 'Libre'}
            />
          ))}
        </div>
        {(user?.rol === 'admin' || user?.rol === 'organizer') && (
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Precio por lugar:</label>
            <input
              type="number"
              value={rentPriceInput}
              onChange={(e) => {
                setRentPriceInput(e.target.value)
                const n = Number(e.target.value)
                if (!Number.isNaN(n)) setRentPrice(n || 0)
              }}
              style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid var(--border, #ccc)', width: 120, color: '#000', background: '#fff' }}
            />
          </div>
        )}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', fontSize: 13, alignItems: 'center', flexWrap: 'wrap' }}>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#2ecc71', marginRight: 4 }} />Libre</span>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#e74c3c', marginRight: 4 }} />Ocupado</span>
          <span style={{ color: 'var(--text-soft)' }}>Click en un punto para cambiar estado · Arrastrar para mover</span>
          {(user?.rol === 'admin' || user?.rol === 'organizer') && (
            <>
              <button type="button" onClick={addZona} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>+ Lugar</button>
              <button type="button" onClick={removeZona} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>- Lugar</button>
              <button type="button" onClick={ordenarZonas} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>Ordenar</button>
            </>
          )}
        </div>
        {selectedSpot && (
          <p style={{ color: 'var(--ok, #2ecc71)', fontSize: 13, fontWeight: 600, marginBottom: '1rem' }}>
            Lugar reservado: {selectedSpot}. (Click en un verde para elegir otro)
          </p>
        )}
        {selectedSpot && (
          <div style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              onClick={cancelRental}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: '#e74c3c',
                color: '#fff',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Cancelar alquiler y pedir reembolso
            </button>
          </div>
        )}
        {refundMsg && (
          <p style={{ color: 'var(--ok, #2ecc71)', fontSize: 13, fontWeight: 600, marginBottom: '1rem' }}>
            {refundMsg}
          </p>
        )}
        {null}
        {checkoutOpen && (
          <CheckoutModal
            open={checkoutOpen}
            onClose={() => { setCheckoutOpen(false); setRentSpot(null) }}
            item={{ nombre: `Lugar ${rentSpot}`, precio: rentPrice }}
            onPay={async () => {
              if (!rentSpot) return {}
              return await crearPagoLugarEstacionamiento(rentSpot, rentPrice)
            }}
          />
        )}

        <div className="catering__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="catering__stat">
              <p className="catering__stat-value">{stat.value}</p>
              <p className="catering__stat-label">{stat.label}</p>
            </div>
          ))}
        </div>
        </>
        )}

        {/* Busqueda de playas eliminada */}

        {/* Formulario de alta/edicion de playa eliminado a pedido del usuario */}

        {/* Tarjetas de playa eliminadas a pedido del usuario */}
      </section>
      )}

      {showAddEst && (
        <div className="event-edit-modal" role="dialog" aria-modal="true">
          <div className="event-edit-modal__card">
            <button type="button" className="event-edit-modal__close" onClick={() => setShowAddEst(false)}>✕</button>
            <h3 className="event-edit-modal__title">Agregar estacionamiento</h3>
            <form onSubmit={handleAddEstacionamiento} style={{ display: 'grid', gap: 8 }}>
              <label className="event-form-label">Evento
                <select className="event-form-input" value={addEstForm.evento_id || eventoId} onChange={(e) => setAddEstForm((p) => ({ ...p, evento_id: e.target.value }))}>
                  <option value="">Seleccioná un evento publicado</option>
                  {eventos.filter((ev) => ev.estado === 'publicado' || !ev.estado).map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.nombre}</option>
                  ))}
                </select>
              </label>
              <label className="event-form-label">Capacidad
                <input className="event-form-input" type="number" value={addEstForm.capacidad} onChange={(e) => setAddEstForm((p) => ({ ...p, capacidad: e.target.value }))} />
              </label>
              <label className="event-form-label">Precio
                <input className="event-form-input" type="number" value={addEstForm.precio} onChange={(e) => setAddEstForm((p) => ({ ...p, precio: e.target.value }))} />
              </label>
              <label className="event-form-label">Estado
                <select className="event-form-input" value={addEstForm.estado} onChange={(e) => setAddEstForm((p) => ({ ...p, estado: e.target.value }))}>
                  <option value="disponible">Disponible</option>
                  <option value="lleno">Lleno</option>
                  <option value="cerrado">Cerrado</option>
                </select>
              </label>
              <div className="event-edit-modal__actions">
                <button type="submit" className="confirm-btn" disabled={addEstBusy}>{addEstBusy ? 'Guardando…' : 'Guardar'}</button>
                <button type="button" className="cancel-btn" onClick={() => setShowAddEst(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedQrPlaya && (
        <EstacionamientoQrModal
          item={selectedQrPlaya}
          canValidate={canValidate}
          onClose={() => setSelectedQrPlaya(null)}
          onUpdated={(updated) => {
            setCelebrate(true)
            setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
            setSelectedQrPlaya(updated)
          }}
        />
      )}
    </main>
  )
}
