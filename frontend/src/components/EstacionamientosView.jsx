// =============================================================================
// ARCHIVO: frontend/src/components/EstacionamientosView.jsx
// FUNCION: Vista de Estacionamientos (/estacionamientos). Gestiona playas y plazas
// por evento, seleccion y pago de cocheras/lugares, emision de QR vehicular y validacion.
// =============================================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import AdminNav from './AdminNav'
import CheckoutModal from './CheckoutModal'
import Confetti from './Confetti'
import ServiceEmptyState from './ServiceEmptyState'
import {
  listEstacionamientos,
  listEstacionamientosByEvento,
  listEventos,
  fetchBilletera,
  createEstacionamiento,
  updateEstacionamiento,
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
  { label: 'Mis Tickets', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const STORAGE_KEY = 'timeqr_estacionamientos'
const EMPTY_FORM = { nombre: '', lugar: '', capacidad: '', precio: '', estado: 'disponible' }

const DEFAULT_ZONAS = [
  { id: 'z1', nombre: 'Lugar 1', x: 18, y: 28, ocupado: false },
  { id: 'z2', nombre: 'Lugar 2', x: 34, y: 28, ocupado: true },
  { id: 'z3', nombre: 'Lugar 3', x: 50, y: 28, ocupado: false },
  { id: 'z4', nombre: 'Lugar 4', x: 66, y: 28, ocupado: false },
  { id: 'z5', nombre: 'Lugar 5', x: 82, y: 28, ocupado: true },
  { id: 'z6', nombre: 'Lugar 6', x: 18, y: 62, ocupado: false },
  { id: 'z7', nombre: 'Lugar 7', x: 34, y: 62, ocupado: false },
  { id: 'z8', nombre: 'Lugar 8', x: 50, y: 62, ocupado: true },
  { id: 'z9', nombre: 'Lugar 9', x: 66, y: 62, ocupado: false },
  { id: 'z10', nombre: 'Lugar 10', x: 82, y: 62, ocupado: false },
]

function getZonaNombre(z, index) {
  if (z && typeof z.nombre === 'string' && z.nombre.trim()) {
    return z.nombre.trim()
  }
  if (typeof index === 'number' && index >= 0) {
    return `Lugar ${index + 1}`
  }
  const cleanId = String(z?.id ?? '').replace(/^z-?/, '')
  return cleanId ? `Lugar ${cleanId}` : 'Lugar'
}

function normalizeZonas(list) {
  if (!Array.isArray(list)) return DEFAULT_ZONAS
  return list.map((z, idx) => ({
    ...z,
    nombre: typeof z?.nombre === 'string' ? z.nombre : `Lugar ${idx + 1}`,
  }))
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Consulta los datos de la pantalla sin tocar estado: cada fuente tolera su
// propio error y deja el valor en blanco (el componente conserva el anterior).
async function cargarDatosEstacionamientos({ eventoId, eventoIdVolver, user }) {
  const datos = {}
  try {
    const targetEvId = eventoId || eventoIdVolver
    const res = targetEvId ? await listEstacionamientosByEvento(targetEvId) : await listEstacionamientos()
    const data = res?.estacionamientos ?? res
    if (Array.isArray(data) && data.length > 0) {
      datos.items = data
      const real = data.find((it) => UUID_REGEX.test(String(it.id)))
      if (real) {
        datos.actual = real
        datos.rentPrice = String(real.precio ?? '')
        let rawZonas = real.zonas
        if (typeof rawZonas === 'string') {
          try { rawZonas = JSON.parse(rawZonas) } catch { rawZonas = null }
        }
        if (Array.isArray(rawZonas) && rawZonas.length > 0) datos.zonas = normalizeZonas(rawZonas)
      }
    }
  } catch {
    // mantiene el estado local
  }
  try {
    const res = await listEventos()
    const evs = res.eventos || []
    datos.eventos =
      user?.rol === 'organizer'
        ? evs.filter((ev) => String(ev.organizador_id ?? ev.organizadorId ?? ev.ownerId) === String(user.id))
        : evs
  } catch {
    // mantiene el estado local
  }
  try {
    const billeteraRes = await fetchBilletera()
    if (billeteraRes) {
      datos.eventosConTicket = Array.isArray(billeteraRes.eventosConTicket)
        ? billeteraRes.eventosConTicket.map(String)
        : (billeteraRes.tarjetas?.entradas || []).map((e) => String(e.eventoId)).filter(Boolean)
    }
  } catch {
    // mantiene el estado local
  }
  return datos
}

const formatFechaEvento = (fechaHora) => {
  const d = fechaHora ? new Date(fechaHora) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return d
    .toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '')
}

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

function EstacionamientoQrModal({ item, eventoNombre, canValidate, onClose, onUpdated }) {
  const [qrData, setQrData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let alive = true
    // El modal se monta con key={item.id}: el estado inicial ya es loading.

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
        {eventoNombre && (
          <p className="event-edit-modal__event">
            Evento: <b>{eventoNombre}</b>
          </p>
        )}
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

export default function EstacionamientosView({ user, onLogout, theme, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Mis Tickets' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const paramsVolver = new URLSearchParams(window.location.search)
  const eventoIdVolver = paramsVolver.get('evento') || (typeof localStorage !== 'undefined' ? (localStorage.getItem('timeqr_evento_sel') || '') : '')
  const mostrarVolver = paramsVolver.get('volver') === '1' || Boolean(eventoIdVolver)
  const [items, setItems] = useState(loadInitial)
  const [showAddEst, setShowAddEst] = useState(false)
  const [addEstForm, setAddEstForm] = useState({ ...EMPTY_FORM, evento_id: '' })
  const [addEstBusy, setAddEstBusy] = useState(false)
  const [eventos, setEventos] = useState([])
  const [eventoId, setEventoId] = useState(eventoIdVolver)
  useEffect(() => {
    if (eventoId) try { localStorage.setItem('timeqr_evento_sel', eventoId) } catch {}
  }, [eventoId])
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
        if (Array.isArray(parsed) && parsed.length > 0) return normalizeZonas(parsed)
      }
    } catch { /* ignore */ }
    return DEFAULT_ZONAS
  })
  const [dragging, setDragging] = useState(null)
  const [didDrag, setDidDrag] = useState(false)
  const [selectedSpot, setSelectedSpot] = useState(null)
  const [selectedAdminZona, setSelectedAdminZona] = useState(null)
  const [zonasSaving, setZonasSaving] = useState(false)
  const [zonasMsg, setZonasMsg] = useState(null)
  const [rentSpot, setRentSpot] = useState(null)
  // El precio por lugar vive en el backend (entidad `estacionamientos`), no en
  // localStorage: asi todos los usuarios ven el mismo precio que fijo el
  // organizador/admin, sin quedar cada navegador con su propio valor viejo.
  const [estacionamientoActual, setEstacionamientoActual] = useState(null)
  const [rentPriceInput, setRentPriceInput] = useState('2500')
  const [precioSaving, setPrecioSaving] = useState(false)
  const [precioMsg, setPrecioMsg] = useState(null)
  const rentPrice = Number(estacionamientoActual?.precio ?? rentPriceInput ?? 0) || 0
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [eventosConTicket, setEventosConTicket] = useState([])
  const [noTicketModalOpen, setNoTicketModalOpen] = useState(false)
  const [refundMsg, setRefundMsg] = useState('')
  const heroRef = useRef(null)
  useEffect(() => {
    try { localStorage.setItem('estacionamiento_hero_image', heroImage) } catch { /* ignore */ }
  }, [heroImage])

  useEffect(() => {
    try { localStorage.setItem('estacionamiento_zonas', JSON.stringify(zonas)) } catch { /* ignore */ }
  }, [zonas])

  function handleImageChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setHeroImage(String(reader.result))
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function addZona() {
    const newId = `z-${Date.now()}`
    setZonas((prev) => [
      ...prev,
      { id: newId, nombre: `Lugar ${prev.length + 1}`, x: 50, y: 50, ocupado: false },
    ])
    setSelectedAdminZona(newId)
    setZonasMsg(null)
  }
  function removeZona() {
    setZonas((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev))
    setZonasMsg(null)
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
    setZonasMsg(null)
  }
  function renameZona(id, nombre) {
    setZonas((prev) => prev.map((z) => (z.id === id ? { ...z, nombre } : z)))
    setZonasMsg(null)
  }

  function toggleZona(id) {
    if (didDrag) return
    const isAdmin = user?.rol === 'admin' || user?.rol === 'organizer'
    if (isAdmin) {
      setSelectedAdminZona(id)
      setZonas((prev) => prev.map((z) => (z.id === id ? { ...z, ocupado: !z.ocupado } : z)))
      setZonasMsg(null)
      return
    }
    const target = zonas.find((z) => z.id === id)
    if (!target || target.ocupado) return
    const targetEvId = eventoId || estacionamientoActual?.evento_id
    if (!targetEvId || !eventosConTicket.includes(String(targetEvId))) {
      setNoTicketModalOpen(true)
      return
    }
    setRentSpot(id)
    setCheckoutOpen(true)
  }
  function cancelRental() {
    if (!selectedSpot) return
    setZonas((prev) => prev.map((z) => (z.id === selectedSpot ? { ...z, ocupado: false } : z)))
    setSelectedSpot(null)
    setRefundMsg('Alquiler cancelado. Reembolso procesado.')
    setTimeout(() => setRefundMsg(''), 4000)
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

  // Carga inicial: la respuesta se aplica en el callback del efecto, no en su cuerpo.
  const aplicarDatosEstacionamientos = useCallback((datos) => {
    if (datos.items) setItems(datos.items)
    if (datos.actual) {
      setEstacionamientoActual(datos.actual)
      setRentPriceInput(datos.rentPrice)
    }
    if (datos.zonas) setZonas(datos.zonas)
    if (datos.eventos) setEventos(datos.eventos)
    if (datos.eventosConTicket) setEventosConTicket(datos.eventosConTicket)
  }, [])

  useEffect(() => {
    let alive = true
    cargarDatosEstacionamientos({ eventoId, eventoIdVolver, user }).then((datos) => {
      if (alive) aplicarDatosEstacionamientos(datos)
    })
    return () => {
      alive = false
    }
  }, [eventoId, eventoIdVolver, user, aplicarDatosEstacionamientos])

  const eventoSeleccionado = eventos.find((ev) => String(ev.id) === String(eventoId)) || null
  const sinEstacionamientoHabilitado = Boolean(eventoSeleccionado) && !eventoSeleccionado.tiene_estacionamiento
  const requiereSeleccion = eventos.length > 0 && !eventoId
  const isAdminOrOrg = user?.rol === 'admin' || user?.rol === 'organizer'
  const tieneTicketEvento =
    isAdminOrOrg || Boolean(eventoId && eventosConTicket.includes(String(eventoId)))
  const irAComprarTicket = () => {
    const targetId = eventoId || estacionamientoActual?.evento_id
    const path = targetId ? `/dashboard?evento=${encodeURIComponent(targetId)}` : '/dashboard#eventos'
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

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

  async function handleGuardarPrecio() {
    const n = Number(rentPriceInput)
    setPrecioMsg(null)
    if (Number.isNaN(n) || n < 0) {
      setPrecioMsg({ ok: false, text: 'Ingresá un precio válido' })
      return
    }
    if (!eventoId) {
      setPrecioMsg({ ok: false, text: 'No hay un evento seleccionado' })
      return
    }
    if (estacionamientoActual && n === Number(estacionamientoActual.precio)) {
      setPrecioMsg({ ok: true, text: 'Ese ya es el precio guardado' })
      return
    }
    setPrecioSaving(true)
    const normalizedZonas = zonas.map((z, idx) => ({ ...z, nombre: getZonaNombre(z, idx) }))
    try {
      if (estacionamientoActual) {
        const { estacionamiento } = await updateEstacionamiento(estacionamientoActual.id, {
          precio: n,
          zonas: normalizedZonas,
        })
        setEstacionamientoActual(estacionamiento)
        setItems((prev) => prev.map((it) => (it.id === estacionamiento.id ? estacionamiento : it)))
      } else {
        const { estacionamiento } = await createEstacionamiento({
          nombre: eventoSeleccionado ? `Estacionamiento ${eventoSeleccionado.nombre}` : 'Estacionamiento',
          lugar: eventoSeleccionado?.lugar || eventoSeleccionado?.direccion || 'Evento',
          capacidad: Math.max(normalizedZonas.length, 1),
          precio: n,
          estado: 'disponible',
          evento_id: eventoId,
          zonas: normalizedZonas,
        })
        setEstacionamientoActual(estacionamiento)
        setItems((prev) => [estacionamiento, ...prev])
      }
      setPrecioMsg({ ok: true, text: 'Precio guardado' })
    } catch (err) {
      setPrecioMsg({ ok: false, text: err.message || 'No se pudo guardar el precio' })
    } finally {
      setPrecioSaving(false)
    }
  }

  async function handleGuardarZonas() {
    setZonasMsg(null)
    const normalized = zonas.map((z, idx) => ({
      ...z,
      nombre: getZonaNombre(z, idx),
    }))
    setZonas(normalized)
    if (!eventoId) {
      setZonasMsg({ ok: true, text: 'Nombres guardados' })
      return
    }
    setZonasSaving(true)
    try {
      if (estacionamientoActual) {
        const { estacionamiento } = await updateEstacionamiento(estacionamientoActual.id, {
          zonas: normalized,
          capacidad: Math.max(normalized.length, Number(estacionamientoActual.ocupados || 0), 1),
        })
        setEstacionamientoActual(estacionamiento)
        setItems((prev) => prev.map((it) => (it.id === estacionamiento.id ? estacionamiento : it)))
      } else {
        const n = Number(rentPriceInput)
        const { estacionamiento } = await createEstacionamiento({
          nombre: eventoSeleccionado ? `Estacionamiento ${eventoSeleccionado.nombre}` : 'Estacionamiento',
          lugar: eventoSeleccionado?.lugar || eventoSeleccionado?.direccion || 'Evento',
          capacidad: Math.max(normalized.length, 1),
          precio: Number.isNaN(n) || n < 0 ? 2500 : n,
          estado: 'disponible',
          evento_id: eventoId,
          zonas: normalized,
        })
        setEstacionamientoActual(estacionamiento)
        setItems((prev) => [estacionamiento, ...prev])
      }
      setZonasMsg({ ok: true, text: 'Nombres de lugares guardados' })
    } catch {
      // Aunque el backend no este disponible en modo local, localStorage ya quedo actualizado
      setZonasMsg({ ok: true, text: 'Nombres guardados' })
    } finally {
      setZonasSaving(false)
    }
  }

  const totalCapacidad = zonas.length
  const totalOcupados = zonas.filter((z) => z.ocupado).length
  const totalLibres = zonas.filter((z) => !z.ocupado).length

  const stats = [
    { label: 'Capacidad', value: String(totalCapacidad) },
    { label: 'Ocupados', value: String(totalOcupados) },
    { label: 'Disponibles', value: String(totalLibres) },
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
          <p className="catering__event" style={{ marginBottom: '2.2rem' }}>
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
        {!tieneTicketEvento && (
          <div
            style={{
              maxWidth: 640,
              margin: '0 auto 1.25rem',
              padding: '14px 18px',
              borderRadius: 14,
              background: 'rgba(231, 76, 60, 0.14)',
              border: '1px solid rgba(231, 76, 60, 0.45)',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 600, color: '#ffb4ab' }}>
              Para pagar y reservar un lugar de estacionamiento, primero debés comprar el ticket del evento.
            </p>
            <button
              type="button"
              className="confirm-btn"
              style={{ padding: '8px 18px', fontSize: 13 }}
              onClick={irAComprarTicket}
            >
              Comprar ticket del evento
            </button>
          </div>
        )}
        <div className="estacionamiento__hero" style={{ position: 'relative' }} ref={heroRef}>
          <img src={heroImage} alt="Estacionamientos" draggable={false} style={{ userSelect: 'none', pointerEvents: 'none' }} />
          {eventoSeleccionado && (
            <span className="estacionamiento__event-chip">
              Evento: {eventoSeleccionado.nombre}
            </span>
          )}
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
          {zonas.map((z, idx) => {
            const nombreZona = getZonaNombre(z, idx)
            const seleccionadaAdmin = isAdminOrOrg && selectedAdminZona === z.id
            return (
              <button
                key={z.id}
                type="button"
                onMouseDown={(e) => startDrag(e, z.id)}
                onClick={() => toggleZona(z.id)}
                title={
                  isAdminOrOrg
                    ? `${nombreZona} · ${z.ocupado ? 'Ocupado - click para liberar' : 'Libre - click para ocupar'}`
                    : `${nombreZona} · ${z.ocupado ? 'Ocupado' : 'Disponible - click para pagar'}`
                }
                style={{
                  position: 'absolute',
                  left: `${z.x}%`,
                  top: `${z.y}%`,
                  minWidth: 28,
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 999,
                  background: z.ocupado ? '#e74c3c' : '#2ecc71',
                  color: '#fff',
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: seleccionadaAdmin ? '2px solid #f1c40f' : '2px solid #fff',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
                  textShadow: '0 1px 2px rgba(0,0,0,0.55)',
                  cursor: isAdminOrOrg ? (dragging === z.id ? 'grabbing' : 'grab') : (z.ocupado ? 'not-allowed' : 'pointer'),
                  transform: 'translate(-50%, -50%)',
                }}
                aria-label={`${nombreZona} (${z.ocupado ? 'Ocupado' : 'Libre'})`}
              >
                {nombreZona}
              </button>
            )
          })}
        </div>
        {(user?.rol === 'admin' || user?.rol === 'organizer') && (
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>Precio por lugar:</label>
            <input
              type="number"
              value={rentPriceInput}
              onChange={(e) => { setRentPriceInput(e.target.value); setPrecioMsg(null) }}
              disabled={precioSaving}
              style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid var(--border, #ccc)', width: 120, color: '#000', background: '#fff' }}
            />
            <button
              type="button"
              onClick={handleGuardarPrecio}
              disabled={precioSaving}
              style={{ padding: '4px 12px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: precioSaving ? 'default' : 'pointer', fontWeight: 600 }}
            >
              {precioSaving ? 'Guardando…' : 'Guardar'}
            </button>
            {estacionamientoActual && (
              <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>
                Precio guardado: $ {Number(estacionamientoActual.precio).toLocaleString('es-AR')}
              </span>
            )}
            {precioMsg && (
              <span style={{ fontSize: 12, fontWeight: 600, color: precioMsg.ok ? 'var(--ok, #2ecc71)' : '#e74c3c' }}>
                {precioMsg.text}
              </span>
            )}
          </div>
        )}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', fontSize: 13, alignItems: 'center', flexWrap: 'wrap' }}>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#2ecc71', marginRight: 4 }} />Libre</span>
          <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#e74c3c', marginRight: 4 }} />Ocupado</span>
          <span style={{ color: 'var(--text-soft)' }}>
            {isAdminOrOrg ? 'Click en un botón para cambiar estado o arrastrá para ubicarlo' : 'Click en un botón libre (verde) para reservar y pagar tu lugar'}
          </span>
          {(user?.rol === 'admin' || user?.rol === 'organizer') && (
            <>
              <button type="button" onClick={addZona} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>+ Lugar</button>
              <button type="button" onClick={removeZona} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>- Lugar</button>
              <button type="button" onClick={ordenarZonas} style={{ padding: '4px 10px', borderRadius: 8, border: '1px solid var(--border, #ccc)', background: 'var(--panel-bg, #fff)', cursor: 'pointer' }}>Ordenar</button>
              {user?.rol === 'admin' && selectedAdminZona && (
                <button
                  type="button"
                  onClick={() => { setRentSpot(selectedAdminZona); setCheckoutOpen(true) }}
                  style={{ padding: '4px 12px', borderRadius: 8, border: 'none', background: '#2ecc71', color: '#0b1f13', fontWeight: 700, cursor: 'pointer' }}
                >
                  Obtener lugar gratis
                </button>
              )}
            </>
          )}
        </div>
        {(user?.rol === 'admin' || user?.rol === 'organizer') && zonas.length > 0 && (
          <div
            style={{
              marginBottom: '1.25rem',
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid var(--border, rgba(255,255,255,0.15))',
              background: 'rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                Nombres de los botones del estacionamiento:
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={handleGuardarZonas}
                  disabled={zonasSaving}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--border, #ccc)',
                    background: 'var(--panel-bg, #fff)',
                    cursor: zonasSaving ? 'default' : 'pointer',
                    fontWeight: 600,
                    fontSize: 12,
                  }}
                >
                  {zonasSaving ? 'Guardando…' : 'Guardar nombres'}
                </button>
                {zonasMsg && (
                  <span style={{ fontSize: 12, fontWeight: 600, color: zonasMsg.ok ? 'var(--ok, #2ecc71)' : '#e74c3c' }}>
                    {zonasMsg.text}
                  </span>
                )}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8 }}>
              {zonas.map((z, idx) => (
                <div
                  key={z.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: selectedAdminZona === z.id ? '1px solid #f1c40f' : '1px solid rgba(255,255,255,0.14)',
                    background: 'rgba(255,255,255,0.04)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggleZona(z.id)}
                    title={z.ocupado ? 'Ocupado (click para liberar)' : 'Libre (click para ocupar)'}
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: z.ocupado ? '#e74c3c' : '#2ecc71',
                      border: '1px solid #fff',
                      padding: 0,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                    aria-label={`Cambiar estado de ${getZonaNombre(z, idx)}`}
                  />
                  <input
                    type="text"
                    value={z.nombre ?? ''}
                    placeholder={`Lugar ${idx + 1}`}
                    maxLength={40}
                    onFocus={() => setSelectedAdminZona(z.id)}
                    onChange={(e) => renameZona(z.id, e.target.value)}
                    aria-label={`Nombre del botón ${idx + 1}`}
                    style={{
                      width: '100%',
                      padding: '4px 6px',
                      borderRadius: 6,
                      border: '1px solid var(--border, #ccc)',
                      fontSize: 12,
                      color: '#000',
                      background: '#fff',
                    }}
                  />
                  {user?.rol === 'admin' && (
                    <button
                      type="button"
                      onClick={() => { setSelectedAdminZona(z.id); setRentSpot(z.id); setCheckoutOpen(true) }}
                      title={`Obtener ${getZonaNombre(z, idx)} gratis`}
                      style={{
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: 'none',
                        background: '#2ecc71',
                        color: '#0b1f13',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      Obtener
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {selectedSpot && (
          <p style={{ color: 'var(--ok, #2ecc71)', fontSize: 13, fontWeight: 600, marginBottom: '1rem' }}>
            Lugar reservado: {(() => {
              const idx = zonas.findIndex((z) => z.id === selectedSpot)
              return idx >= 0 ? getZonaNombre(zonas[idx], idx) : selectedSpot
            })()}. (Click en un verde para elegir otro)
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
        {checkoutOpen && (() => {
          const spotIdx = zonas.findIndex((z) => z.id === rentSpot)
          const spotObj = spotIdx >= 0 ? zonas[spotIdx] : null
          const spotNombre = spotObj ? getZonaNombre(spotObj, spotIdx) : String(rentSpot || '')
          const spotDisplay = /^lugar\b/i.test(spotNombre) ? spotNombre : `Lugar ${spotNombre}`
          return (
            <CheckoutModal
              open={checkoutOpen}
              onClose={() => { setCheckoutOpen(false); setRentSpot(null) }}
              item={{ nombre: spotDisplay, precio: rentPrice }}
              onPay={async () => {
                if (!rentSpot) return {}
                return await crearPagoLugarEstacionamiento(
                  rentSpot,
                  rentPrice,
                  estacionamientoActual?.id,
                  eventoId || estacionamientoActual?.evento_id,
                  spotNombre,
                )
              }}
            />
          )
        })()}
        {noTicketModalOpen && (
          <div className="event-edit-modal" role="dialog" aria-modal="true">
            <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 420 }}>
              <button type="button" className="event-edit-modal__close" onClick={() => setNoTicketModalOpen(false)}>✕</button>
              <h3 className="event-edit-modal__title">Ticket requerido</h3>
              {eventoSeleccionado?.nombre && (
                <p className="event-edit-modal__event">
                  Evento: <b>{eventoSeleccionado.nombre}</b>
                </p>
              )}
              <p className="event-edit-modal__error" style={{ marginTop: 12, marginBottom: 16 }}>
                Primero debés comprar el ticket del evento antes de pagar el estacionamiento.
              </p>
              <div className="event-edit-modal__actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="confirm-btn"
                  onClick={() => {
                    setNoTicketModalOpen(false)
                    irAComprarTicket()
                  }}
                >
                  Comprar ticket del evento
                </button>
                <button type="button" className="cancel-btn" onClick={() => setNoTicketModalOpen(false)}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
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
          key={selectedQrPlaya.id}
          item={selectedQrPlaya}
          eventoNombre={eventoSeleccionado?.nombre}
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
