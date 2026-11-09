import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import imagesLoaded from 'imagesloaded'
import AdminNav from './AdminNav'
import EditEventoModal from './EditEventoModal'
import { SHANE_IMAGES } from './shaneImages'
import { renderEntranceQr } from '../hooks/useEntradaQr'
import { frameImageFile } from '../utils/frameImage'
import { obtenerDireccionActual, eventoMapsQuery } from '../utils/maps'
import { openMapModal } from '../utils/mapModalStore'
import { listEventos, uploadEventoImagen, uploadEventoTicketImagen, createEvento, updateEvento, deleteEvento, publicarEvento, createEntrada, crearPago } from '../api/client'
import CheckoutModal from './CheckoutModal'
import EventServicesCards from './EventServicesCards'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'
import './styles/repeating.css'
import './styles/modal-bass.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Billetera', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

// ── Shane Weber · effect 01 (de Dashboard.prub.jsx) ──
// SHANE_IMAGES ahora vive en shaneImages.js y se comparte con el calendario.

const SHANE_ITEMS = [
  { title: 'drift — a04', desc: 'Model: Amelia Hart' },
  { title: 'veil — k18', desc: 'Model: Irina Volkova' },
  { title: 'ember — m45', desc: 'Model: Charlotte Byrne' },
  { title: 'gleam — s12', desc: 'Model: Anastasia Morozova' },
  { title: 'bloom — j29', desc: 'Model: Eva Ramirez' },
  { title: 'whisper — v87', desc: 'Model: Milana Petrova' },
  { title: 'trace — z05', desc: 'Model: Sofia Carter' },
  { title: 'flicker — q62', desc: 'Model: Alina Kuznetsova' },
]

const SHANE_DEMO_DATES = [
  '2027-03-12T21:00:00-03:00',
  '2027-03-18T20:00:00-03:00',
  '2027-03-24T19:30:00-03:00',
  '2027-04-02T21:00:00-03:00',
]

const SHANE_CONFIG = {
  clipPathDirection: 'top-bottom',
  autoAdjustHorizontalClipPath: true,
  steps: 6,
  stepDuration: 0.35,
  stepInterval: 0.05,
  moverPauseBeforeExit: 0.14,
  rotationRange: 0,
  wobbleStrength: 0,
  panelRevealEase: 'sine.inOut',
  gridItemEase: 'sine',
  moverEnterEase: 'sine.in',
  moverExitEase: 'sine',
  panelRevealDurationFactor: 2,
  clickedItemDurationFactor: 2,
  gridItemStaggerFactor: 0.3,
  moverBlendMode: false,
  pathMotion: 'linear',
  sineAmplitude: 50,
  sineFrequency: Math.PI,
}

const lerp = (a, b, t) => a + (b - a) * t

const normalizeText = (value) =>
  (value ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const computeArrowState = (el) => {
  if (!el) return [false, false]
  return [el.scrollLeft > 8, el.scrollLeft + el.clientWidth < el.scrollWidth - 8]
}

function getEventDateParts(value) {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) {
    return { day: '—', month: 'Fecha', year: 'Por confirmar', time: 'A confirmar' }
  }

  return {
    day: new Intl.DateTimeFormat('es-AR', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('es-AR', { month: 'long' }).format(date),
    year: new Intl.DateTimeFormat('es-AR', { year: 'numeric' }).format(date),
    time: `${new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date)} h`,
  }
}

const formatPrecioEvento = (precio) =>
  `$ ${Number(precio ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

function CheckoutIcon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'qr' && (
        <>
          <rect x="3" y="3" width="6" height="6" rx="1" />
          <rect x="15" y="3" width="6" height="6" rx="1" />
          <rect x="3" y="15" width="6" height="6" rx="1" />
          <path d="M15 15h2v2h-2zM19 15h2M15 19v2M19 19h2v2" />
        </>
      )}
      {name === 'tarjeta' && (
        <>
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
          <path d="M2.5 9.5h19M6 15h4" />
        </>
      )}
      {name === 'efectivo' && (
        <>
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6 9.5h.01M18 14.5h.01" />
        </>
      )}
      {name === 'billetera' && (
        <>
          <path d="M4 6.5h14a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12" />
          <path d="M15 11h6v5h-6a2.5 2.5 0 0 1 0-5Z" />
        </>
      )}
      {name === 'close' && <path d="m7 7 10 10M17 7 7 17" />}
      {name === 'arrow' && <path d="M5 12h14m-5-5 5 5-5 5" />}
    </svg>
  )
}

const SpeechRecognitionAPI =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

function ImageEditModal({ evento, onClose, onSaved }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(evento.imagen_url || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [ox, setOx] = useState(0)
  const [oy, setOy] = useState(0)

  function onFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Solo se permiten imágenes')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setZoom(1); setOx(0); setOy(0)
    setError('')
  }

  async function handleSave() {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const framed = await frameImageFile(file, zoom, ox, oy)
      await uploadEventoImagen(evento.id, framed)
      onSaved()
    } catch (err) {
      setError(err.message || 'No se pudo subir la imagen')
      setBusy(false)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`Editar imagen de ${evento.nombre}`}>
      <div className="event-edit-modal__card">
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">✕</button>
        <h3 className="event-edit-modal__title">Cambiar imagen</h3>
        <p className="event-edit-modal__name">{evento.nombre}</p>
        {preview ? (
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
            <img className="event-edit-modal__preview" src={preview} alt={evento.nombre} style={{ transform: `translate(${ox}%, ${oy}%) scale(${zoom})`, transformOrigin: 'center', transition: 'transform 120ms ease', objectFit: 'contain' }} />
          </div>
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
        )}
        {file && (
          <div style={{ display: 'grid', gap: 8, marginBottom: '1rem' }}>
            <label style={{ fontSize: 12 }}>Zoom
              <input type="range" min="0.5" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Horizontal
              <input type="range" min="-30" max="30" step="1" value={ox} onChange={(e) => setOx(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Vertical
              <input type="range" min="-30" max="30" step="1" value={oy} onChange={(e) => setOy(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
          </div>
        )}
        <label className="event-edit-modal__file-label">
          Elegir archivo
          <input className="event-edit-modal__file" type="file" accept="image/*" onChange={onFileSelected} />
        </label>
        {error && <p className="event-edit-modal__error">{error}</p>}
        <div className="event-edit-modal__actions">
          <button type="button" className="confirm-btn" onClick={handleSave} disabled={!file || busy}>
            {busy ? 'Subiendo…' : 'Guardar'}
          </button>
          <button type="button" className="cancel-btn" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  )
}

function CreateEventoModal({ user, onClose, onCreated }) {
  const isAdmin = user?.rol === 'admin'
  const [form, setForm] = useState({ nombre: '', direccion: '', lugar: '', fecha_hora: '', entradas_disponibles: '', precio: '', tiene_catering: false, tiene_estacionamiento: false })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [ox, setOx] = useState(0)
  const [oy, setOy] = useState(0)
  const [locating, setLocating] = useState(false)

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  }

  function setCheckboxField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.checked }))
  }

  async function handleUseCurrentLocation() {
    setLocating(true)
    setError('')
    try {
      const direccion = await obtenerDireccionActual()
      setForm((prev) => ({ ...prev, direccion }))
    } catch (err) {
      if (err?.code === 1) setError('Permiso de ubicación denegado. Habilitalo en el navegador para usar esta función.')
      else if (err?.code === 3) setError('No se pudo obtener la ubicación a tiempo. Probá de nuevo.')
      else setError(err.message || 'No se pudo obtener la ubicación actual')
    } finally {
      setLocating(false)
    }
  }

  function onFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Solo se permiten imágenes')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setZoom(1); setOx(0); setOy(0)
    setError('')
  }

  async function handleSave() {
    if (!form.nombre.trim() || !form.lugar.trim() || !form.fecha_hora || !form.entradas_disponibles) {
      setError('Completá nombre, lugar, fecha y entradas disponibles')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { evento } = await createEvento({
        nombre: form.nombre.trim(),
        direccion: form.direccion.trim() || null,
        lugar: form.lugar.trim(),
        fecha_hora: new Date(form.fecha_hora).toISOString(),
        entradas_disponibles: Number(form.entradas_disponibles),
        precio: form.precio ? Number(form.precio) : 0,
        ...(isAdmin
          ? {
              tiene_catering: form.tiene_catering,
              tiene_estacionamiento: form.tiene_estacionamiento,
            }
          : {}),
      })
      if (file) {
        try {
          const framed = await frameImageFile(file, zoom, ox, oy)
          await uploadEventoImagen(evento.id, framed)
        } catch {
          setError('Evento creado, pero la imagen no se pudo subir')
          setBusy(false)
          onCreated()
          return
        }
      }
      onCreated()
    } catch (err) {
      setError(err.message || 'No se pudo crear el evento')
      setBusy(false)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label="Nuevo evento">
      <div className="event-edit-modal__card">
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">✕</button>
        <h3 className="event-edit-modal__title">Nuevo evento</h3>

        {preview ? (
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
            <img className="event-edit-modal__preview" src={preview} alt="Vista previa" style={{ transform: `translate(${ox}%, ${oy}%) scale(${zoom})`, transformOrigin: 'center', transition: 'transform 120ms ease', objectFit: 'contain' }} />
          </div>
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
        )}

        {file && (
          <div style={{ display: 'grid', gap: 8, marginBottom: '1rem' }}>
            <label style={{ fontSize: 12 }}>Zoom
              <input type="range" min="0.5" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Horizontal
              <input type="range" min="-30" max="30" step="1" value={ox} onChange={(e) => setOx(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Vertical
              <input type="range" min="-30" max="30" step="1" value={oy} onChange={(e) => setOy(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
          </div>
        )}

        <label className="event-form-label">
          Nombre *
          <input className="event-form-input" value={form.nombre} onChange={setField('nombre')} maxLength={160} />
        </label>
        <label className="event-form-label">
          Ubicación (dirección para Google Maps)
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="event-form-input"
              value={form.direccion}
              onChange={setField('direccion')}
              maxLength={300}
              placeholder="Ej: Av. Corrientes 1234, Buenos Aires"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="btn-glass"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
            >
              {locating ? 'Buscando…' : '📍 Usar mi ubicación'}
            </button>
          </div>
        </label>
        <label className="event-form-label">
          Nombre del lugar *
          <input className="event-form-input" value={form.lugar} onChange={setField('lugar')} maxLength={200} placeholder="Ej: Estadio Monumental" />
          <small style={{ display: 'block', opacity: 0.6, marginTop: 4, fontWeight: 400 }}>
            Es solo una etiqueta (no se usa para el mapa): cargá la dirección arriba para que el mapa ubique el evento.
          </small>
        </label>
        <label className="event-form-label">
          Fecha y hora *
          <input className="event-form-input" type="datetime-local" value={form.fecha_hora} onChange={setField('fecha_hora')} />
        </label>
        <label className="event-form-label">
          Entradas disponibles *
          <input className="event-form-input" type="number" min="1" value={form.entradas_disponibles} onChange={setField('entradas_disponibles')} />
        </label>
        <label className="event-form-label">
          Precio de la entrada (ARS)
          <input className="event-form-input" type="number" min="0" step="0.01" placeholder="0 = evento gratuito" value={form.precio} onChange={setField('precio')} />
        </label>

        {isAdmin && (
          <div style={{ display: 'grid', gap: 6, margin: '0.5rem 0 1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.tiene_catering} onChange={setCheckboxField('tiene_catering')} />
              Habilitar catering para este evento
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.tiene_estacionamiento} onChange={setCheckboxField('tiene_estacionamiento')} />
              Habilitar estacionamiento para este evento
            </label>
          </div>
        )}

        <label className="event-edit-modal__file-label">
          Imagen
          <input className="event-edit-modal__file" type="file" accept="image/*" onChange={onFileSelected} />
        </label>
        {error && <p className="event-edit-modal__error">{error}</p>}
        <div className="event-edit-modal__actions">
          <button type="button" className="confirm-btn" onClick={handleSave} disabled={busy}>
            {busy ? 'Guardando…' : 'Crear evento'}
          </button>
          <button type="button" className="cancel-btn" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  )
}

function ShaneWeberStrip({ eventos = [], canEdit = false, user = null, onImagenUpdated = () => {}, onEventosUpdated = () => {}, onNavigate = null }) {
  const ripRef = useRef(null)
  const apiRef = useRef(null)
  const gridRef = useRef(null)
  const autoOpenedPreviewRef = useRef(false)
  const panelTicketFileRef = useRef(null)
  const currentPanelEventoIdRef = useRef(null)
  const ticketRequestIdRef = useRef(0)
  const lenisRef = useRef(null)
  const latestRef = useRef({ eventos, user, onNavigate })
  useEffect(() => {
    latestRef.current = { eventos, user, onNavigate }
  }, [eventos, user, onNavigate])
  const [editTarget, setEditTarget] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [publishingId, setPublishingId] = useState(null)
  const [publishError, setPublishError] = useState('')
  const [previewItem, setPreviewItem] = useState(null)

  useEffect(() => {
    if (previewItem) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      // Lenis mueve la pagina con transform aunque el body tenga overflow
      // hidden, asi que hay que pausarlo mientras el modal esta abierto para
      // que el scroll dentro del modal no arrastre el dashboard de fondo.
      lenisRef.current?.stop()
      return () => {
        document.body.style.overflow = prev
        lenisRef.current?.start()
      }
    }
    document.body.style.overflow = ''
  }, [previewItem])
  const [checkoutEvento, setCheckoutEvento] = useState(null)
  const [checkoutReturnItem, setCheckoutReturnItem] = useState(null)
  const [checkoutQr, setCheckoutQr] = useState(null)
  const [checkoutPago, setCheckoutPago] = useState(null)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [query, setQuery] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [, setCanScrollPrev] = useState(false)
  const [, setCanScrollNext] = useState(true)

  const updateArrows = () => {
    const [prev, next] = computeArrowState(gridRef.current)
    setCanScrollPrev(prev)
    setCanScrollNext(next)
  }

  const scroll = (dir) => {
    const el = gridRef.current
    if (!el) return
    const amount = el.clientWidth * 0.82
    el.scrollBy({ left: dir === 'next' ? amount : -amount, behavior: 'smooth' })
  }

  async function handlePanelTicketImgChange(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    const id = currentPanelEventoIdRef.current
    if (!f || !id) return
    if (!f.type.startsWith('image/')) return
    const panel = document.querySelector('.rip.dash-rip-strip .panel') || document.querySelector('.panel')
    const barcode = panel?.querySelector('.lolla-barcode')
    const img = panel?.querySelector('.lolla-ticket-img')
    if (barcode) barcode.style.display = 'none'
    if (img) img.style.display = 'block'
    try {
      const { evento: ev } = await uploadEventoTicketImagen(id, f)
      if (img) img.src = ev?.ticket_imagen_url || URL.createObjectURL(f)
      onEventosUpdated()
    } catch {
      if (img) img.style.display = 'none'
      if (barcode) barcode.style.display = ''
    }
  }

  useEffect(() => {
    const root = ripRef.current
    if (!root) return
    const originalConfig = { ...SHANE_CONFIG }
    const config = { ...SHANE_CONFIG }
    const frame = root.querySelectorAll('.frame, .heading')
    const panel = root.querySelector('.panel')
    const panelContent = panel.querySelector('.panel__content')
    const panelImg = panel.querySelector('.panel__img')
    let isAnimating = false
    let isPanelOpen = false
    let currentItem = null
    let cancelled = false

    const getElementCenter = (el) => {
      const rect = el.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
    const getClipPathsForDirection = (direction) => {
      switch (direction) {
        case 'bottom-top':
          return { from: 'inset(0% 0% 100% 0%)', reveal: 'inset(0% 0% 0% 0%)', hide: 'inset(100% 0% 0% 0%)' }
        case 'left-right':
          return { from: 'inset(0% 100% 0% 0%)', reveal: 'inset(0% 0% 0% 0%)', hide: 'inset(0% 0% 0% 100%)' }
        case 'right-left':
          return { from: 'inset(0% 0% 0% 100%)', reveal: 'inset(0% 0% 0% 0%)', hide: 'inset(0% 100% 0% 0%)' }
        case 'top-bottom':
        default:
          return { from: 'inset(100% 0% 0% 0%)', reveal: 'inset(0% 0% 0% 0%)', hide: 'inset(0% 0% 100% 0%)' }
      }
    }
    const extractItemConfigOverrides = (item) => {
      const overrides = {}
      if (item.dataset.clipPathDirection) overrides.clipPathDirection = item.dataset.clipPathDirection
      if (item.dataset.steps) overrides.steps = parseInt(item.dataset.steps)
      if (item.dataset.stepDuration) overrides.stepDuration = parseFloat(item.dataset.stepDuration)
      if (item.dataset.stepInterval) overrides.stepInterval = parseFloat(item.dataset.stepInterval)
      if (item.dataset.rotationRange) overrides.rotationRange = parseFloat(item.dataset.rotationRange)
      if (item.dataset.wobbleStrength) overrides.wobbleStrength = parseFloat(item.dataset.wobbleStrength)
      if (item.dataset.moverPauseBeforeExit) overrides.moverPauseBeforeExit = parseFloat(item.dataset.moverPauseBeforeExit)
      if (item.dataset.panelRevealEase) overrides.panelRevealEase = item.dataset.panelRevealEase
      if (item.dataset.gridItemEase) overrides.gridItemEase = item.dataset.gridItemEase
      if (item.dataset.moverEnterEase) overrides.moverEnterEase = item.dataset.moverEnterEase
      if (item.dataset.moverExitEase) overrides.moverExitEase = item.dataset.moverExitEase
      if (item.dataset.panelRevealDurationFactor) overrides.panelRevealDurationFactor = parseFloat(item.dataset.panelRevealDurationFactor)
      if (item.dataset.clickedItemDurationFactor) overrides.clickedItemDurationFactor = parseFloat(item.dataset.clickedItemDurationFactor)
      if (item.dataset.gridItemStaggerFactor) overrides.gridItemStaggerFactor = parseFloat(item.dataset.gridItemStaggerFactor)
      if (item.dataset.moverBlendMode) overrides.moverBlendMode = item.dataset.moverBlendMode
      if (item.dataset.pathMotion) overrides.pathMotion = item.dataset.pathMotion
      if (item.dataset.sineAmplitude) overrides.sineAmplitude = parseFloat(item.dataset.sineAmplitude)
      if (item.dataset.sineFrequency) overrides.sineFrequency = parseFloat(item.dataset.sineFrequency)
      if (item.dataset.autoAdjustHorizontalClipPath) overrides.autoAdjustHorizontalClipPath = item.dataset.autoAdjustHorizontalClipPath === 'true'
      return overrides
    }
    const hideFrame = () => {
      gsap.to(frame, { opacity: 0, duration: 0.5, ease: 'sine.inOut', pointerEvents: 'none' })
    }
    const showFrame = () => {
      gsap.to(frame, { opacity: 1, duration: 0.5, ease: 'sine.inOut', pointerEvents: 'auto' })
    }
    const positionPanelBasedOnClick = (clickedItem) => {
      const centerX = getElementCenter(clickedItem).x
      const windowHalf = window.innerWidth / 2
      const isLeftSide = centerX < windowHalf
      if (config.autoAdjustHorizontalClipPath) {
        if (config.clipPathDirection === 'left-right' || config.clipPathDirection === 'right-left') {
          config.clipPathDirection = isLeftSide ? 'left-right' : 'right-left'
        }
      }
    }
    const extractSrcFromImgURL = (imgURL) => imgURL.slice(4, -1).replace(/["']/g, '')
    const extractItemData = (item) => {
      const imgDiv = item.querySelector('.grid__item-image')
      const caption = item.querySelector('figcaption')
      const imgURL = imgDiv.style.backgroundImage
      return {
        imgURL,
        src: extractSrcFromImgURL(imgURL),
        title: caption.querySelector('h3').textContent,
        desc: caption.querySelector('p').textContent,
      }
    }
    const setPanelContent = ({ src, title, desc }) => {
      panelImg.src = src
      panelImg.alt = title
      panel.querySelector('h3').textContent = title
      panel.querySelector('p').textContent = desc
      const ticket = panelContent.querySelector('.lolla-ticket')
      const titleEl = panelContent.querySelector('.lolla-title')
      if (titleEl) titleEl.textContent = title
      if (ticket) {
        const parts = title.split('—')
        const tipo = parts[0]?.trim() || 'General'
        const code = parts[1]?.trim().toUpperCase() || '—'
        const lugar = desc.replace(/^Model:\s*/i, '') || '—'
        ticket.querySelector('.lolla-tipo').textContent = tipo
        ticket.querySelector('.lolla-num').textContent = code
        ticket.querySelector('.lolla-lugar').textContent = lugar
        ticket.querySelector('.lolla-fecha').textContent = '21 MAR 2026'
        ticket.querySelector('.lolla-precio').textContent = '$85.000'
        const stage = ticket.querySelector('.lolla-stage-img')
        if (stage) stage.style.backgroundImage = `url(${src})`
        const id = currentPanelEventoIdRef.current
        const ev = (eventos || []).find((e) => String(e.id) === String(id))
        const tImg = ev?.ticket_imagen_url
        const barcode = ticket.querySelector('.lolla-barcode')
        const timg = ticket.querySelector('.lolla-ticket-img')
        if (tImg && timg) {
          timg.src = tImg
          timg.style.display = 'block'
          if (barcode) barcode.style.display = 'none'
        } else {
          if (timg) { timg.style.display = 'none'; timg.src = '' }
          if (barcode) barcode.style.display = ''
        }
      }
    }
    const computeStaggerDelays = (clickedItem, items) => {
      const baseCenter = getElementCenter(clickedItem)
      const distances = Array.from(items).map((el) => {
        const center = getElementCenter(el)
        return Math.hypot(center.x - baseCenter.x, center.y - baseCenter.y)
      })
      const max = Math.max(...distances) || 1
      return distances.map((d) => (d / max) * config.gridItemStaggerFactor)
    }
    const animateGridItems = (items, clickedItem, delays) => {
      const clipPaths = getClipPathsForDirection(config.clipPathDirection)
      gsap.to(items, {
        opacity: 0,
        scale: (i, el) => (el === clickedItem ? 1 : 0.8),
        duration: (i, el) => (el === clickedItem ? config.stepDuration * config.clickedItemDurationFactor : 0.3),
        ease: config.gridItemEase,
        clipPath: (i, el) => (el === clickedItem ? clipPaths.from : 'none'),
        delay: (i) => delays[i],
      })
    }
    const createMoverStyle = (step, index, imgURL) => {
      const style = {
        backgroundImage: imgURL,
        position: 'fixed',
        left: step.left,
        top: step.top,
        width: step.width,
        height: step.height,
        clipPath: getClipPathsForDirection(config.clipPathDirection).from,
        zIndex: 1000 + index,
        backgroundPosition: '50% 50%',
        rotationZ: gsap.utils.random(-config.rotationRange, config.rotationRange),
      }
      if (config.moverBlendMode) style.mixBlendMode = config.moverBlendMode
      return style
    }
    const scheduleCleanup = (movers) => {
      const cleanupDelay = config.steps * config.stepInterval + config.stepDuration * 2 + config.moverPauseBeforeExit
      gsap.delayedCall(cleanupDelay, () => movers.forEach((m) => m.remove()))
    }
    const generateMotionPath = (startRect, endRect, steps) => {
      const path = []
      const fullSteps = steps + 2
      const startCenter = { x: startRect.left + startRect.width / 2, y: startRect.top + startRect.height / 2 }
      const endCenter = { x: endRect.left + endRect.width / 2, y: endRect.top + endRect.height / 2 }
      for (let i = 0; i < fullSteps; i++) {
        const t = i / (fullSteps - 1)
        const width = lerp(startRect.width, endRect.width, t)
        const height = lerp(startRect.height, endRect.height, t)
        const centerX = lerp(startCenter.x, endCenter.x, t)
        const centerY = lerp(startCenter.y, endCenter.y, t)
        const sineOffset = config.pathMotion === 'sine' ? Math.sin(t * config.sineFrequency) * config.sineAmplitude : 0
        const wobbleX = (Math.random() - 0.5) * config.wobbleStrength
        const wobbleY = (Math.random() - 0.5) * config.wobbleStrength
        path.push({ left: centerX - width / 2 + wobbleX, top: centerY - height / 2 + sineOffset + wobbleY, width, height })
      }
      return path.slice(1, -1)
    }
    const revealPanel = (endImg) => {
      const clipPaths = getClipPathsForDirection(config.clipPathDirection)
      panel.classList.add('is-open')
      gsap.set(panelContent, { opacity: 0 })
      gsap.set(panel, { opacity: 1, pointerEvents: 'auto' })
      gsap
        .timeline({ defaults: { duration: config.stepDuration * config.panelRevealDurationFactor, ease: config.panelRevealEase } })
        .fromTo(endImg, { clipPath: clipPaths.hide }, { clipPath: clipPaths.reveal, pointerEvents: 'auto', delay: config.steps * config.stepInterval })
        .fromTo(panelContent, { y: 25 }, { duration: 1, ease: 'expo', opacity: 1, y: 0, delay: config.steps * config.stepInterval, onComplete: () => { isAnimating = false; isPanelOpen = true } }, '<-=.2')
    }
    const animateTransition = (startEl, endEl, imgURL) => {
      hideFrame()
      const path = generateMotionPath(startEl.getBoundingClientRect(), endEl.getBoundingClientRect(), config.steps)
      const fragment = document.createDocumentFragment()
      const clipPaths = getClipPathsForDirection(config.clipPathDirection)
      path.forEach((step, index) => {
        const mover = document.createElement('div')
        mover.className = 'mover'
        gsap.set(mover, createMoverStyle(step, index, imgURL))
        fragment.appendChild(mover)
        const delay = index * config.stepInterval
        gsap.timeline({ delay }).fromTo(mover, { opacity: 0.4, clipPath: clipPaths.hide }, { opacity: 1, clipPath: clipPaths.reveal, duration: config.stepDuration, ease: config.moverEnterEase }).to(mover, { clipPath: clipPaths.from, duration: config.stepDuration, ease: config.moverExitEase }, `+=${config.moverPauseBeforeExit}`)
      })
      document.body.appendChild(fragment)
      scheduleCleanup(document.querySelectorAll('.mover'))
      revealPanel(endEl)
    }
    const lockScroll = () => {
      lenis.stop()
      document.body.style.overflow = 'hidden'
    }
    const unlockScroll = () => {
      lenis.start()
      document.body.style.overflow = ''
    }
    const resetQrBlock = () => {
      const qrBlock = panel.querySelector('.lolla-qr-block')
      const qrErrorEl = panel.querySelector('.lolla-qr-error')
      const reservaEl = panel.querySelector('.lolla-reserva')
      if (qrBlock) qrBlock.style.display = 'none'
      if (qrErrorEl) qrErrorEl.style.display = 'none'
      if (reservaEl) reservaEl.textContent = '★ RESERVA TU ENTRADA ★'
    }

    const emitTicketForEvento = async (eventoId) => {
      const qrImg = panel.querySelector('.lolla-qr-img')
      const qrBlock = panel.querySelector('.lolla-qr-block')
      const qrStatus = panel.querySelector('.lolla-qr-status')
      const qrUrlEl = panel.querySelector('.lolla-qr-url')
      const qrErrorEl = panel.querySelector('.lolla-qr-error')
      const reservaEl = panel.querySelector('.lolla-reserva')
      const openBtn = panel.querySelector('.lolla-qr-open')
      const requestId = ++ticketRequestIdRef.current

      try {
        const { entrada } = await createEntrada(eventoId)
        const { url, qrDataUrl } = await renderEntranceQr(entrada.token)
        if (cancelled || ticketRequestIdRef.current !== requestId) return
        if (qrImg) qrImg.src = qrDataUrl
        if (qrStatus) qrStatus.textContent = `Entrada emitida · ${entrada.status}`
        if (qrUrlEl) qrUrlEl.textContent = url
        if (openBtn) {
          openBtn.onclick = () => {
            apiRef.current?.close()
            const path = `/entrada/${entrada.token}`
            const nav = latestRef.current.onNavigate
            if (nav) nav(path)
            else window.location.assign(path)
          }
        }
        if (qrBlock) qrBlock.style.display = 'flex'
        if (reservaEl) reservaEl.textContent = '★ ENTRADA EMITIDA ★'
      } catch (err) {
        if (cancelled || ticketRequestIdRef.current !== requestId) return
        if (qrErrorEl) {
          qrErrorEl.textContent = err.message || 'No se pudo generar la entrada QR'
          qrErrorEl.style.display = 'block'
        }
        if (reservaEl) reservaEl.textContent = '★ RESERVA TU ENTRADA ★'
      }
    }

    const onGridItemClick = (item) => {
      if (isAnimating) return
      isAnimating = true
      lockScroll()
      const overrides = extractItemConfigOverrides(item)
      Object.assign(config, overrides)
      positionPanelBasedOnClick(item)
      const { imgURL, src, title, desc } = extractItemData(item)
      const img = new Image()
      img.onload = () => {
        if (cancelled) {
          isAnimating = false
          unlockScroll()
          return
        }
        currentItem = item
        const eventoId = item.getAttribute('data-evento-id') || ''
        currentPanelEventoIdRef.current = eventoId
        setPanelContent({ src, title, desc })
        resetQrBlock()
        const { eventos: freshEventos, user: freshUser } = latestRef.current
        const evFull = freshEventos.find((e) => String(e.id) === String(eventoId))
        const canEmit = Boolean(eventoId) && (!evFull || evFull.estado === 'publicado' || !evFull.estado) && freshUser?.rol !== 'staff'
        if (canEmit) {
          const reservaEl = panel.querySelector('.lolla-reserva')
          if (reservaEl) reservaEl.textContent = 'GENERANDO QR…'
          emitTicketForEvento(eventoId)
        }
        const allItems = root.querySelectorAll('.grid__item')
        const delays = computeStaggerDelays(item, allItems)
        animateGridItems(allItems, item, delays)
        animateTransition(item.querySelector('.grid__item-image'), panelImg, imgURL)
      }
      img.onerror = () => {
        isAnimating = false
        unlockScroll()
      }
      img.src = src
    }
    const resetView = () => {
      if (isAnimating) return
      isAnimating = true
      ticketRequestIdRef.current++
      resetQrBlock()
      const allItems = root.querySelectorAll('.grid__item')
      const delays = computeStaggerDelays(currentItem, allItems)
      gsap.timeline({
        defaults: { duration: config.stepDuration, ease: 'expo' },
        onComplete: () => {
          panel.classList.remove('is-open')
          isAnimating = false
          isPanelOpen = false
          unlockScroll()
        },
      }).to(panel, { opacity: 0 }).add(showFrame, 0).set(panel, { opacity: 0, pointerEvents: 'none' }).set(panelImg, { clipPath: 'inset(0% 0% 100% 0%)' }).set(allItems, { clipPath: 'none', opacity: 0, scale: 0.8 }, 0).to(allItems, { opacity: 1, scale: 1, delay: (i) => delays[i] }, '>')
      Object.assign(config, originalConfig)
    }
    const onKeydown = (e) => { if (e.key === 'Escape' && isPanelOpen && !isAnimating) resetView() }
    apiRef.current = { open: onGridItemClick, close: resetView }
    document.addEventListener('keydown', onKeydown)
    // allowNestedScroll deja scrollear nativo dentro del panel y de la grilla,
    // en vez de que Lenis se quede con el wheel y mueva la pagina.
    const lenis = new Lenis({ lerp: 0.1, allowNestedScroll: true })
    lenisRef.current = lenis
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    const reveal = () => { if (cancelled) return; root.classList.remove('loading'); requestAnimationFrame(updateArrows) }
    const fallback = window.setTimeout(reveal, 1200)
    imagesLoaded(root.querySelectorAll('.grid__item-image'), { background: true }, reveal)
    const gridEl = gridRef.current
    gridEl?.addEventListener('scroll', updateArrows, { passive: true })
    window.addEventListener('resize', updateArrows)
    // inicial
    setTimeout(updateArrows, 400)
    return () => {
      cancelled = true
      apiRef.current = null
      window.clearTimeout(fallback)
      document.removeEventListener('keydown', onKeydown)
      gridEl?.removeEventListener('scroll', updateArrows)
      window.removeEventListener('resize', updateArrows)
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      lenisRef.current = null
      document.body.style.overflow = ''
      root.classList.remove('loading')
      document.querySelectorAll('.mover').forEach((m) => m.remove())
      panel.classList.remove('is-open')
    }
  }, [])

  function openPreview(item) {
    setPreviewItem(item)
  }

  function closePreview() {
    setPreviewItem(null)
  }

  function handlePreviewPagarTicket(item) {
    setCheckoutReturnItem(item)
    closePreview()
    handleItemClick(null, item)
  }

  function closeCheckout() {
    setCheckoutReturnItem(null)
    setCheckoutEvento(null)
  }

  function handleCheckoutBack() {
    setCheckoutEvento(null)
    setCheckoutReturnItem(null)
    if (checkoutReturnItem) openPreview(checkoutReturnItem)
  }

  function buildVolverParams(item) {
    const params = new URLSearchParams({ volver: '1' })
    if (item?.id) params.set('evento', item.id)
    return params.toString()
  }

  function handlePreviewCatering(item) {
    closePreview()
    const path = `/catering?${buildVolverParams(item)}`
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

  function handlePreviewEstacionamiento(item) {
    closePreview()
    const path = `/estacionamientos?${buildVolverParams(item)}`
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

  const handleItemClick = (e, passedItem) => {
    const el = passedItem ? null : e?.currentTarget
    const id = passedItem?.id || (el?.getAttribute('data-evento-id') ?? '')
    const title = passedItem?.title || el?.querySelector('h3')?.textContent || 'Evento'
    const place = passedItem?.desc || el?.querySelector('.event-ticket__location')?.textContent || ''
    const ev = (id ? eventos.find((x) => String(x.id) === String(id)) : null) || {
      id: id || null,
      nombre: title,
      lugar: place,
      estado: id ? 'publicado' : null,
    }
    setCheckoutEvento(ev)
    setCheckoutQr(null)
    setCheckoutPago(null)
    setCheckoutError('')

    const precio = Number(ev?.precio || 0)
    if (id && precio > 0) {
      return
    }

    setCheckoutBusy(true)
    createEntrada(id)
      .then(async ({ entrada }) => {
        const { url, qrDataUrl } = await renderEntranceQr(entrada.token)
        setCheckoutQr({ entrada, url, qr: qrDataUrl })
      })
      .catch(async (err) => {
        // Fallback: si no se puede emitir una entrada (evento no publicado,
        // usuario staff, demo, etc.), generamos un QR local al evento para
        // que el modal siempre muestre un codigo QR.
        try {
          const fallbackUrl = id
            ? `${window.location.origin}/eventos/${id}`
            : `${window.location.origin}/dashboard#eventos`
          const { url, qrDataUrl } = await renderEntranceQr(fallbackUrl)
          setCheckoutQr({ entrada: null, url, qr: qrDataUrl })
          setCheckoutError('')
        } catch {
          setCheckoutError(err.message || 'No se pudo generar el código QR')
        }
      })
      .finally(() => {
        setCheckoutBusy(false)
      })
  }

  const recognitionRef = useRef(null)

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.()
      recognitionRef.current = null
    }
  }, [])

  function stopListening() {
    recognitionRef.current?.stop?.()
    recognitionRef.current = null
    setListening(false)
  }

  function toggleVoiceSearch() {
    if (!SpeechRecognitionAPI) {
      setVoiceError('La búsqueda por voz no está soportada en este navegador')
      return
    }
    if (listening) {
      stopListening()
      return
    }

    const recognition = new SpeechRecognitionAPI()
    recognition.lang = 'es-AR'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? ''
      setQuery(transcript.trim())
      setVoiceError('')
    }
    recognition.onerror = (event) => {
      setVoiceError(
        event.error === 'not-allowed'
          ? 'Necesitás permitir el uso del micrófono'
          : 'No se pudo escuchar, probá de nuevo',
      )
    }
    recognition.onend = () => {
      recognitionRef.current = null
      setListening(false)
    }

    recognitionRef.current = recognition
    setVoiceError('')
    setListening(true)
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setListening(false)
      setVoiceError('No se pudo iniciar la búsqueda por voz')
    }
  }

  const canManage = (ownerId) =>
    Boolean(user) && (user.rol === 'admin' || user.id === ownerId)

  async function handlePublish(evento) {
    if (!evento?.id || publishingId) return
    setPublishingId(evento.id)
    setPublishError('')
    try {
      await publicarEvento(evento.id)
      setPublishingId(null)
      onEventosUpdated()
    } catch (err) {
      setPublishError(err.message || 'No se pudo publicar el evento')
      setPublishingId(null)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteEvento(confirmDelete.id)
      setConfirmDelete(null)
      setDeleting(false)
      onEventosUpdated()
    } catch (err) {
      setDeleteError(err.message || 'No se pudo borrar el evento')
      setDeleting(false)
    }
  }

  const allItems =
    eventos.length > 0
      ? eventos.map((ev, i) => ({
          key: ev.id,
          id: ev.id,
          ownerId: ev.organizador_id,
          estado: ev.estado,
          title: ev.nombre,
          desc: ev.lugar || 'Lugar por confirmar',
          direccion: ev.direccion || '',
          description: ev.descripcion || 'Viví una experiencia única y asegurá tu lugar con acceso digital mediante código QR.',
          entradas_disponibles: ev.entradas_disponibles ?? ev.aforo,
          ...getEventDateParts(ev.fecha_hora),
          img: ev.imagen_url || SHANE_IMAGES[i % SHANE_IMAGES.length],
        }))
      : SHANE_ITEMS.map((item, i) => ({
          key: `demo-${i}`,
          id: null,
          ownerId: null,
          estado: null,
          title: item.title,
          desc: item.desc,
          description: 'Una experiencia seleccionada para vos, con acceso digital y validación rápida mediante código QR.',
          entradas_disponibles: null,
          ...getEventDateParts(SHANE_DEMO_DATES[i % SHANE_DEMO_DATES.length]),
          img: SHANE_IMAGES[i % SHANE_IMAGES.length],
        }))

  const search = normalizeText(query)
  const items = search
    ? allItems.filter((item) => normalizeText(item.title).includes(search))
    : allItems

  const previewEventoFull = previewItem?.id ? eventos.find((ev) => String(ev.id) === String(previewItem.id)) : null
  const previewPrecio = previewEventoFull ? Number(previewEventoFull.precio || 0) : 0
  const previewTieneUbicacion = Boolean(previewItem?.desc) && previewItem.desc !== 'Lugar por confirmar'

  // Al volver desde Catering/Estacionamientos con ?evento=<id> (botón "Volver al
  // panel del evento"), reabrimos la vista previa de ese mismo evento.
  useEffect(() => {
    if (autoOpenedPreviewRef.current) return
    if (!eventos.length) return
    const eventoId = new URLSearchParams(window.location.search).get('evento')
    if (!eventoId) return
    autoOpenedPreviewRef.current = true
    const match = allItems.find((item) => String(item.id) === eventoId)
    // oxlint-disable-next-line react/set-state-in-effect
    if (match) openPreview(match)
  }, [eventos, allItems])

  useEffect(() => {
    const el = gridRef.current
    if (!el) return
    el.scrollLeft = 0
    const [prev, next] = computeArrowState(el)
    setCanScrollPrev(prev)
    setCanScrollNext(next)
  }, [query])

  return (
    <section id="eventos" className="rip loading dash-rip-strip" ref={ripRef} aria-label="Eventos — Repeating Image Transition">
      <div className="rip-gallery">
        <div className="heading">
          <div className="heading__group">
            <h2 className="heading__title">Eventos</h2>
            {canEdit && (
              <button type="button" className="event-new-btn" onClick={() => setCreateOpen(true)}>
                + Nuevo evento
              </button>
            )}
          </div>
          <div className="event-search" role="search">
            <div className="InputContainer">
              <svg className="searchIcon" width="20px" viewBox="0 0 24 24" height="20px" xmlns="http://www.w3.org/2000/svg">
                <path fill="none" d="M0 0h24v24H0z"></path>
                <path d="M15.5 14h-.79l-.28-.27A6.518 6.518 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"></path>
              </svg>
              <input
                className="input"
                id="search-input"
                placeholder="Buscar por nombre..."
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar evento por nombre"
              />
            </div>
            <div className="border"></div>
            <button
              aria-label={listening ? 'Detener búsqueda por voz' : 'Búsqueda por voz'}
              aria-pressed={listening}
              className={`micButton${listening ? ' is-listening' : ''}`}
              onClick={toggleVoiceSearch}
              type="button"
            >
              <svg width="20px" viewBox="0 0 384 512" height="20px" className="micIcon" xmlns="http://www.w3.org/2000/svg">
                <path d="M192 0C139 0 96 43 96 96V256c0 53 43 96 96 96s96-43 96-96V96c0-53-43-96-96-96zM64 216c0-13.3-10.7-24-24-24s-24 10.7-24 24v40c0 89.1 66.2 162.7 152 174.4V464H120c-13.3 0-24 10.7-24 24s10.7 24 24 24h72 72c13.3 0 24-10.7 24-24s-10.7-24-24-24H216V430.4c85.8-11.7 152-85.3 152-174.4V216z"></path>
              </svg>
            </button>
          </div>
          {voiceError && <p className="event-search-error">{voiceError}</p>}
          {publishError && <p className="event-search-error">{publishError}</p>}
        </div>
        <div className="event-slider-wrap">
          <button
            className="slider-arrow slider-arrow--prev"
            onClick={() => scroll('prev')}
            aria-label="Ver anteriores"
            type="button"
            style={{ opacity: 1 }}
          >
            ‹
          </button>
          <div className="grid" ref={gridRef}>
            {items.length === 0 && (
              <p className="event-search-empty">Sin resultados para “{query.trim()}”</p>
            )}
            {items.map((item, i) => (
              <figure
                key={item.key}
                className="grid__item event-ticket"
                role="img"
                aria-labelledby={`shane-cap-${i}`}
                data-evento-id={item.id ?? ''}
              >
                <div className="grid__item-image" style={{ backgroundImage: `url(${item.img})`, cursor: 'pointer' }} onClick={() => openPreview(item)} />
                {canEdit && item.id && canManage(item.ownerId) && (
                  <div className="event-item-actions">
                    {item.estado === 'borrador' && (
                      <button
                        type="button"
                        className="event-publish-btn"
                        aria-label={`Publicar ${item.title}`}
                        title="Publicar evento (visible para participantes)"
                        disabled={publishingId === item.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setPublishError('')
                          handlePublish(eventos.find((ev) => ev.id === item.id) ?? { id: item.id, nombre: item.title })
                        }}
                      >
                        {publishingId === item.id ? '…' : 'Publicar'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="event-edit-btn"
                      aria-label={`Editar imagen de ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        const target = eventos.find((ev) => ev.id === item.id) ?? { id: item.id, nombre: item.title, imagen_url: item.img }
                        setEditTarget(target)
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="event-delete-btn"
                      aria-label={`Borrar ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteError('')
                        setConfirmDelete(eventos.find((ev) => ev.id === item.id) ?? { id: item.id, nombre: item.title })
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
                      </svg>
                    </button>
                  </div>
                )}
                {item.estado && item.estado !== 'publicado' && (
                  <span className={`event-state-badge event-state-badge--${item.estado}`}>
                    {item.estado}
                  </span>
                )}
                <figcaption className="grid__item-caption event-ticket__content" id={`shane-cap-${i}`}>
                  <div className="event-ticket__header">
                    <div className="event-ticket__heading">
                      <span className="event-ticket__brand">TIMEQR · ENTRADA DIGITAL</span>
                      <h3>{item.title}</h3>
                    </div>
                    <p className="event-ticket__location">
                      <span className="pin-wrapper" aria-hidden="true" style={{ display: 'inline-block', width: 18, height: 22, transform: 'scale(0.12)', transformOrigin: 'left center', verticalAlign: 'middle', marginRight: 4, marginTop: -22 }}>
                        <span className="pin"><span className="inner-circle"></span></span>
                        <span className="base-shadow">
                          <span className="ring outer"></span>
                          <span className="ring inner"></span>
                        </span>
                      </span>
                      {item.desc}
                    </p>
                  </div>
                  <p className="event-ticket__description" style={{ fontSize: 14 }}>{item.description}</p>
                  <div className="event-ticket__footer">
                    <div className="event-ticket__date">
                      <strong>{item.day}</strong>
                      <span>
                        {item.month}
                        <small>{item.year}</small>
                      </span>
                    </div>
                    <div className="event-ticket__schedule">
                      <span>
                        <small>Inicio</small>
                        {item.time}
                      </span>
                      <span>
                        <small>Entradas disponibles</small>
                        {item.entradas_disponibles ? `${item.entradas_disponibles}` : 'General'}
                      </span>
                    </div>
                  </div>
                  <div className="event-ticket__preview-cta">
                    <button
                      type="button"
                      className="event-preview-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        openPreview(item)
                      }}
                    >
                      Vista previa →
                    </button>
                  </div>
                </figcaption>
                <div className="event-ticket__barcode" aria-hidden="true">
                  <span>{item.id ? String(item.id).slice(0, 8).toUpperCase() : `DEMO-${i + 1}`}</span>
                </div>
              </figure>
            ))}
          </div>
          <button
            className="slider-arrow slider-arrow--next"
            onClick={() => scroll('next')}
            aria-label="Ver siguientes"
            type="button"
            style={{ opacity: 1 }}
          >
            ›
          </button>
        </div>
      </div>
      <figure className="panel" role="img" aria-labelledby="shane-panel-cap">
        <img className="panel__img" alt="" />
        <figcaption className="panel__content" id="shane-panel-cap">
          <h3 style={{ display: 'none' }} />
          <p style={{ display: 'none' }} />
          <button type="button" className="panel__close" aria-label="Close preview" onClick={(e) => { e.preventDefault(); e.stopPropagation(); apiRef.current?.close() }}>Close</button>
          <div className="lolla-header">
            <h2 className="lolla-title" />
            <div className="lolla-entrada">ENTRADA</div>
            <span className="lolla-ga">GA</span>
          </div>
          <div className="lolla-ticket" aria-hidden="false">
            <div className="lolla-body">
              <div className="lolla-left">
                <div className="lolla-field"><span>FECHA:</span><b className="lolla-fecha">21 MAR 2026</b></div>
                <div className="lolla-field"><span>LUGAR:</span><b className="lolla-lugar">—</b></div>
                <div className="lolla-field"><span>TIPO DE ENTRADA:</span><b className="lolla-tipo">General</b></div>
                <div className="lolla-field"><span>PRECIO:</span><b className="lolla-precio">$85.000</b></div>
              </div>
              <div className="lolla-right" style={{ position: 'relative' }}>
                <div className="lolla-n">N° ENTRADA:</div>
                <div className="lolla-num">—</div>
                <div className="lolla-barcode" aria-hidden="true" />
                <img className="lolla-ticket-img" alt="Ticket" style={{ display: 'none', width: '100%', height: 92, objectFit: 'cover', borderRadius: 4, border: '1px solid rgba(184,255,106,0.25)' }} />
                {canEdit && (
                  <>
                    <button
                      type="button"
                      className="lolla-ticket-edit"
                      onClick={() => panelTicketFileRef.current?.click()}
                      style={{ position: 'absolute', top: 2, right: 2, padding: '2px 6px', borderRadius: 6, border: 'none', background: 'rgba(0,0,0,0.65)', color: '#fff', cursor: 'pointer', fontSize: 9, fontWeight: 700 }}
                      aria-label="Cambiar imagen del ticket"
                    >
                      ✎
                    </button>
                    <input ref={panelTicketFileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePanelTicketImgChange} />
                  </>
                )}
                <div className="lolla-scissors">✂</div>
              </div>
            </div>
            <div className="lolla-stage">
              <div className="lolla-stage-img" />
              <div className="lolla-access">ACCESS</div>
            </div>
            <div className="lolla-footer">
              <span className="lolla-reserva">★ RESERVA TU ENTRADA ★</span>
              <span className="lolla-cut">✂</span>
            </div>
            <div className="lolla-qr-block" style={{ display: 'none' }}>
              <img className="lolla-qr-img" alt="Código QR de la entrada" />
              <div className="lolla-qr-info">
                <div className="lolla-qr-status" />
                <div className="lolla-qr-url" />
                <button type="button" className="lolla-qr-open btn-glass">
                  Abrir QR en puerta →
                </button>
              </div>
            </div>
            <p className="lolla-qr-error" style={{ display: 'none' }} />
          </div>
        </figcaption>
      </figure>
      {previewItem && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Vista previa de ${previewItem.title}`} onClick={closePreview}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ overflow: 'visible' }}>
            <span className="modal-clip" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="#c7c7c7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </span>
            <button className="modal-close" aria-label="Cerrar modal" onClick={closePreview}>&times;</button>
            <div style={{ maxHeight: '85vh', overflowY: 'auto', paddingRight: '0.25rem', overscrollBehavior: 'contain' }}>

            <div className="modal-header">
              <h2 className="modal-title">{previewItem.title}</h2>
              <div className="modal-subtitle">
                <p className="details">
                  {previewTieneUbicacion ? (
                    <button
                      type="button"
                      onClick={() => openMapModal(eventoMapsQuery({ lugar: previewItem.desc, direccion: previewItem.direccion }), previewItem.desc)}
                      style={{ color: 'inherit', textDecoration: 'underline', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}
                      title="Ver mapa"
                    >
                      📍 {previewItem.desc}
                    </button>
                  ) : (
                    previewItem.desc
                  )}
                </p>
              </div>
            </div>

            <div className="modal-image-wrapper">
              <img src={previewItem.img || 'tu-imagen.jpg'} alt={previewItem.title} className="modal-image" />
            </div>

            {previewPrecio > 0 && (
              <p className="event-edit-modal__name" style={{ margin: '0 0 1rem' }}>
                Precio de la entrada: {formatPrecioEvento(previewPrecio)}
              </p>
            )}

            <EventServicesCards
              onTicket={() => handlePreviewPagarTicket(previewItem)}
              onCatering={() => handlePreviewCatering(previewItem)}
              onParking={() => handlePreviewEstacionamiento(previewItem)}
            />

            <div className="modal-footer">
              <div className="footer-left">
                <h3 className="modal-footer-title">
                  {previewItem.description ? previewItem.description : (<>CLOSE<br />WHEN THE<br />BASS FADES</>)}
                </h3>
              </div>
              {!previewItem.description && (
                <div className="footer-right">
                  <span className="brand-logo">BASS</span>
                  <p className="quote">WE DON'T DO VIP – WE DO BPM</p>
                  <p className="locations">
                    * 22 Mercer Street, Basement – NYC<br />
                    * 17 Rue des Frères Pradignac – Cannes
                  </p>
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}
      {editTarget && (
        <EditEventoModal
          evento={editTarget}
          user={user}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null)
            onImagenUpdated()
          }}
        />
      )}
      {createOpen && (
        <CreateEventoModal
          user={user}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false)
            onEventosUpdated()
          }}
        />
      )}
      {checkoutEvento && (
        <CheckoutModal
          open={true}
          onClose={closeCheckout}
          onBack={checkoutReturnItem ? handleCheckoutBack : undefined}
          evento={checkoutEvento}
        />
      )}
      {confirmDelete && (
        <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label="Borrar evento">
          <div className="event-edit-modal__card">
            <h3 className="event-edit-modal__title">Borrar evento</h3>
            <p className="event-edit-modal__name">{confirmDelete.nombre}</p>
            <p className="event-delete-warning">Esta acción no se puede deshacer.</p>
            {deleteError && <p className="event-edit-modal__error">{deleteError}</p>}
            <div className="event-edit-modal__actions">
              <button type="button" className="confirm-btn confirm-btn--danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Borrando…' : 'Borrar'}
              </button>
              <button type="button" className="cancel-btn" onClick={() => setConfirmDelete(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

const FAQ_ITEMS = [
  {
    num: '00.',
    question: '¿Cómo compro o reservo una entrada desde el dashboard?',
    answer:
      'Hacé clic únicamente en la imagen del evento (no en el resto de la tarjeta). Se abrirá el checkout de pago para completar la compra.',
  },
  {
    num: '01.',
    question: '¿Cómo reservo una entrada o un servicio para un evento?',
    answer:
      'Elegí el evento desde la cartelera principal, seleccioná tu tipo de entrada o servicio adicional (catering o estacionamiento) y confirmá tu reserva. Recibirás al instante tu código QR único para presentar en puerta.',
  },
  {
    num: '02.',
    question: '¿Cuáles son los plazos de reserva y acreditación?',
    answer:
      'Podés adquirir tus accesos hasta el inicio del evento sujeto a la disponibilidad del aforo. La acreditación mediante código QR es inmediata una vez confirmada la operación.',
  },
  {
    num: '03.',
    question: '¿Cubren todo tipo de eventos y predios?',
    answer:
      'Sí, TimeQR se adapta a festivales, conferencias, eventos corporativos y celebraciones privadas en cualquier predio, gestionando accesos, sectores VIP, playas de estacionamiento y gastronomía en tiempo real.',
  },
  {
    num: '04.',
    question: '¿Cuentan con validación segura contra duplicados en puerta?',
    answer:
      'Cada ticket posee un token criptográfico único que se valida en milisegundos al escanearse en el acceso, bloqueando automáticamente cualquier intento de reutilización o falsificación.',
  },
  {
    num: '05.',
    question: '¿Aceptan reservas corporativas y para grupos?',
    answer:
      'Contamos con gestión para empresas y organizadores que requieren emitir múltiples acreditaciones, asignar cupos de estacionamiento y coordinar servicios de catering para sus invitados.',
  },
  {
    num: '06.',
    question: '¿Qué incluye la gestión de catering y estacionamiento?',
    answer:
      'Desde tu panel podés consultar los menús gastronómicos disponibles por evento y reservar tu plaza de estacionamiento con anticipación para llegar con total tranquilidad.',
  },
  {
    num: '07.',
    question: '¿Puedo modificar o cancelar una reserva realizada?',
    answer:
      'Podés gestionar cambios o solicitar la baja de tu reserva desde tu cuenta antes de la fecha del evento, de acuerdo con las políticas establecidas por cada organizador.',
  },
]

function FaqSection() {
  const [openIndex, setOpenIndex] = useState(null)
  const [query, setQuery] = useState('')
  const [aiAnswer, setAiAnswer] = useState('')
  const [aiLoading, setAiLoading] = useState(false)

  const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || 'AQ.Ab8RN6KCFwcwQSomaIsBMqqI1TBN-kqwXi9bqAetAuzRLw2w-A'

  const q = query.trim().toLowerCase()
  const filtered = FAQ_ITEMS.filter((item) =>
    `${item.question} ${item.answer}`.toLowerCase().includes(q),
  )
  const qTokens = q.split(/\W+/).filter(Boolean)
  const scored = FAQ_ITEMS.map((item) => {
    const text = `${item.question} ${item.answer}`.toLowerCase()
    const score = qTokens.reduce((acc, t) => acc + (text.includes(t) ? 1 : 0), 0)
    return { item, score }
  }).sort((a, b) => b.score - a.score)
  const best = scored[0]
  const hasMatch = Boolean(q && best && best.score > 0)

  const askAI = async () => {
    if (!query.trim()) return
    setAiLoading(true)
    setAiAnswer('')
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Eres un asistente de TimeQR. Responde en español, breve y claro. Instrucción importante: para comprar o reservar una entrada desde el dashboard, el usuario debe hacer clic únicamente en la imagen del evento, no en el resto de la tarjeta. Contexto FAQ: ${FAQ_ITEMS.map((i) => i.question + ' ' + i.answer).join(' ')} Pregunta del usuario: ${query}` }] }],
        }),
      })
      const data = await res.json()
      if (data?.error) setAiAnswer(`Error IA: ${data.error.message}`)
      else setAiAnswer(data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Sin respuesta')
    } catch {
      setAiAnswer('Error al consultar la IA')
    } finally {
      setAiLoading(false)
    }
  }

  const toggleItem = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx))
  }

  return (
    <section className="dash-faq" aria-label="Preguntas frecuentes">
      <div className="dash-faq__inner">
        <div className="dash-faq__intro">
          <h2 className="dash-faq__title">
            Las respuestas a tus preguntas
            <br />
            antes incluso de hacerlas.
          </h2>
          <span className="dash-faq__rule" aria-hidden="true" />
          <p className="dash-faq__lead">
            Desde la reserva hasta el acceso en puerta, respondemos a tus dudas para que cada
            evento se viva con total serenidad.
          </p>
        </div>

        <div> 
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Preguntale a la IA..."
            style={{ flex: 1, padding: '10px 14px', borderRadius: 12, border: '1px solid #ccc', fontSize: 14, color: '#000', background: '#fff' }}
          />
          <button
            type="button"
            onClick={askAI}
            disabled={aiLoading}
            style={{ padding: '10px 16px', borderRadius: 12, border: 'none', background: '#111', color: '#fff', cursor: 'pointer' }}
          >
            {aiLoading ? '...' : 'Preguntar'}
          </button>
        </div>
        {aiAnswer && (
          <div style={{ marginTop: 12, padding: 12, border: '1px solid #ccc', borderRadius: 12, background: '#f9f9f9', color: '#000' }}>
            <strong>Respuesta IA:</strong>{' '}
            {aiAnswer}
          </div>
        )}
        <div className="dash-faq__list">
          {filtered.map((item, idx) => {
            const isOpen = openIndex === idx
            const panelId = `dash-faq-panel-${idx}`
            const btnId = `dash-faq-btn-${idx}`
            return (
              <div key={item.num} className={`dash-faq__item${isOpen ? ' is-open' : ''}`}>
                <button
                  id={btnId}
                  type="button"
                  className="dash-faq__trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(idx)}
                >
                  <span className="dash-faq__q">
                    <span className="dash-faq__num">{item.num}</span> {item.question}
                  </span>
                  <svg
                    className="dash-faq__chevron"
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  className="dash-faq__panel"
                  aria-hidden={!isOpen}
                >
                  <div className="dash-faq__panel-inner">
                    <p className="dash-faq__answer">{item.answer}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        </div>
      </div>
    </section>
  )
}

export default function DashboardView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const [isFlipping, setIsFlipping] = useState(false)
  const [circle, setCircle] = useState({ x: 50, y: 50 })
  const [eventos, setEventos] = useState([])

  // ── Sticky Hero Reveal (portado de /prub) ──
  const stickyWrapRef = useRef(null)
  const stickyMediaRef = useRef(null)
  const stickyContentRef = useRef(null)

  useEffect(() => {
    const wrap = stickyWrapRef.current
    const media = stickyMediaRef.current
    const content = stickyContentRef.current
    if (!wrap || !media || !content) return
    let raf = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function update() {
      raf = 0
      const rect = wrap.getBoundingClientRect()
      const vh = window.innerHeight || 1
      // 0 = hero visible, 1 = el body ya lo cubre
      const progress = Math.min(1, Math.max(0, -rect.top / (vh * 0.9)))
      if (!reduced) {
        media.style.transform = `scale(${1 + progress * 0.18}) translate3d(0, ${progress * 60}px, 0)`
        content.style.transform = `translate3d(0, ${progress * -80}px, 0)`
        content.style.opacity = String(1 - progress * 0.85)
      } else {
        media.style.transform = ''
        content.style.transform = ''
        content.style.opacity = '1'
      }
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const loadEventos = useCallback(async () => {
    try {
      const res = await listEventos()
      setEventos(res.eventos ?? [])
    } catch {
      setEventos([])
    }
  }, [])

  useEffect(() => {
    // Carga inicial de datos desde la API: setState ocurre tras el await,
    // por lo que no hay render en cascada sincronico.
    // oxlint-disable-next-line react/set-state-in-effect
    loadEventos()
  }, [loadEventos])

  const canEditEventos = user?.rol === 'admin' || user?.rol === 'organizer'

  function handleThemeToggle(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setCircle({ x, y })
    setIsFlipping(true)
    theme?.toggle(e)
    window.setTimeout(() => setIsFlipping(false), 700)
  }

  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Billetera' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  return (
    <main className="dash-wrap">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <div className="dash-lux-nav">
        <AdminNav
          items={navItems}
          onNavigate={onNavigate}
          contact={
            <button
              type="button"
              className="maison-contact"
              onClick={() => {
                if (canEditEventos) {
                  document.querySelector('#eventos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  window.setTimeout(() => {
                    document.querySelector('.event-new-btn')?.click()
                  }, 600)
                } else {
                  document.querySelector('.dash-legal-footer')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              }}
            >
              {canEditEventos ? 'Nuevo evento' : 'Contacto'}
            </button>
          }
          lang={
            <>
              {user && (
                <div className="maison-user">
                  <span className="maison-user-email">{user.email}</span>
                  <span className="maison-user-rol">{user.rol}</span>
                </div>
              )}
              {theme && (
                <button
                  className={`maison-menu-item${isFlipping ? ' is-flipping' : ''}`}
                  onClick={handleThemeToggle}
                  aria-label="Cambiar tema"
                  style={{ '--circle-x': `${circle.x}%`, '--circle-y': `${circle.y}%` }}
                  type="button"
                >
                  <span aria-hidden="true">{theme.isDark ? '☀' : '☾'}</span>
                  {theme.isDark ? 'Modo claro' : 'Modo oscuro'}
                </button>
              )}
              {onOpenPalette && (
                <button className="maison-menu-item" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
                  <span aria-hidden="true">⌘</span> Paleta <kbd>Ctrl+K</kbd>
                </button>
              )}
              <button className="maison-menu-item maison-menu-item--logout" onClick={onLogout} type="button">
                Cerrar sesión
              </button>
            </>
          }
        />
      </div>

      <section className="dash-main dash-sticky-reveal dash-lux" ref={stickyWrapRef}>
        <div className="dash-hero dash-hero--sticky dash-hero--lux parallax">
          <div className="dash-hero-media" ref={stickyMediaRef} aria-hidden="true">
            <img
              className="hero-lux"
              src="/Diseños/watermarked_img_9784656567511527941.jpg"
              alt=""
            />
            <span className="hero-lux-veil" aria-hidden="true" />
          </div>
          <div
            className="dash-brand dash-brand--lux"
            aria-label="Time QR"
            ref={stickyContentRef}
          >
            <p className="lux-eyebrow">TimeQR — Sencillo y rápido</p>
            <h1 className="lux-title">Cada evento se convierte<br />en un momento de excepción.</h1>
            <p className="lux-sub">
              Más que un acceso, una experiencia pensada en cada detalle.
              Elegancia, control y confort en tus eventos, 24/24.
            </p>
            <button
              type="button"
              className="lux-cta"
              onClick={() => document.querySelector('#eventos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              Explorar eventos
            </button>
          </div>
        </div>

        <div className="dash-sticky-body">
        <ShaneWeberStrip
          eventos={eventos}
          canEdit={canEditEventos}
          user={user}
          onImagenUpdated={loadEventos}
          onEventosUpdated={loadEventos}
          onNavigate={onNavigate}
        />

        <FaqSection />

        <footer className="dash-legal-footer" aria-label="Footer legal y redes">
          <div className="legal-inner">
            <div className="legal-copy">
              <span>© 2026 TimeQR — Sencillo y rápido</span>
              <span>Hecho con ♥ en Chaco · Todos los derechos reservados</span>
            </div>
            <div className="legal-links">
              <a href="#" onClick={(e) => e.preventDefault()}>Privacidad</a>
              <a href="#" onClick={(e) => e.preventDefault()}>Términos</a>
              <a href="#" onClick={(e) => e.preventDefault()}>Contacto</a>
            </div>
            <div className="legal-social" aria-label="Redes sociales">
              <a href="https://www.instagram.com/6astonazula?utm_source=qr&vrfl=OXgzMmJzaHdmNWlj" target="_blank" rel="noreferrer" aria-label="Instagram" className="social-btn social-btn--instagram">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /></svg>
              </a>
              <a href="https://x.com/Gaston41338200" target="_blank" rel="noreferrer" aria-label="X" className="social-btn social-btn--x">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 3H22l-6.9 7.9L23 21h-6.2l-4.8-6.3L6.5 21H3.4l7.4-8.5L3 3h6.4l4.3 5.7L18.9 3Z" /></svg>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="social-btn social-btn--facebook">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V3h-3c-2.76 0-5 2.24-5 5v3H6v4h3v5h4v-5h3l1-4h-4V8c0-.55.45-1 1-1Z" /></svg>
              </a>
              <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok" className="social-btn social-btn--tiktok">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M16 8a4 4 0 0 1 3 1.5V5a6 6 0 0 0-3-1 6 6 0 0 0-6 6v8a4 4 0 1 0 4-4V8Z" /></svg>
              </a>
            </div>
          </div>
        </footer>
        </div>
      </section>
    </main>
  )
}
