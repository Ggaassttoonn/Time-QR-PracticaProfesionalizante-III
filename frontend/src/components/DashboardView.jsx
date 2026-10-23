import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import imagesLoaded from 'imagesloaded'
import AdminNav from './AdminNav'
import { SHANE_IMAGES } from './shaneImages'
import { renderEntranceQr } from '../hooks/useEntradaQr'
import { listEventos, uploadEventoImagen, createEvento, deleteEvento, publicarEvento, createEntrada } from '../api/client'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'
import './styles/repeating.css'
import './styles/eventoCard.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Entradas', href: '/entradas', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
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

const SpeechRecognitionAPI =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

function ImageEditModal({ evento, onClose, onSaved }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(evento.imagen_url || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function onFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Solo se permiten imágenes')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setError('')
  }

  async function handleSave() {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      await uploadEventoImagen(evento.id, file)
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
          <img className="event-edit-modal__preview" src={preview} alt={evento.nombre} />
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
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

function CreateEventoModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ nombre: '', lugar: '', fecha_hora: '', aforo: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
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
    setError('')
  }

  async function handleSave() {
    if (!form.nombre.trim() || !form.lugar.trim() || !form.fecha_hora || !form.aforo) {
      setError('Completá nombre, lugar, fecha y aforo')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { evento } = await createEvento({
        nombre: form.nombre.trim(),
        lugar: form.lugar.trim(),
        fecha_hora: new Date(form.fecha_hora).toISOString(),
        aforo: Number(form.aforo),
      })
      if (file) {
        try {
          await uploadEventoImagen(evento.id, file)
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
          <img className="event-edit-modal__preview" src={preview} alt="Vista previa" />
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
        )}

        <label className="event-form-label">
          Nombre *
          <input className="event-form-input" value={form.nombre} onChange={setField('nombre')} maxLength={160} />
        </label>
        <label className="event-form-label">
          Lugar *
          <input className="event-form-input" value={form.lugar} onChange={setField('lugar')} maxLength={200} />
        </label>
        <label className="event-form-label">
          Fecha y hora *
          <input className="event-form-input" type="datetime-local" value={form.fecha_hora} onChange={setField('fecha_hora')} />
        </label>
        <label className="event-form-label">
          Aforo *
          <input className="event-form-input" type="number" min="1" value={form.aforo} onChange={setField('aforo')} />
        </label>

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
  const [editTarget, setEditTarget] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [publishingId, setPublishingId] = useState(null)
  const [publishError, setPublishError] = useState('')
  const [query, setQuery] = useState('')
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [, setCanScrollPrev] = useState(false)
  const [, setCanScrollNext] = useState(true)
  const [activeEventoId, setActiveEventoId] = useState('')
  const [activeEstado, setActiveEstado] = useState('')
  const [ticketQr, setTicketQr] = useState(null)
  const [ticketBusy, setTicketBusy] = useState(false)
  const [ticketError, setTicketError] = useState('')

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
        setActiveEventoId(item.dataset.eventoId || '')
        setActiveEstado(item.dataset.eventoEstado || '')
        setTicketQr(null)
        setTicketError('')
        setPanelContent({ src, title, desc })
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
      document.body.style.overflow = ''
      root.classList.remove('loading')
      document.querySelectorAll('.mover').forEach((m) => m.remove())
      panel.classList.remove('is-open')
    }
  }, [])

  const handleItemClick = (e) => { apiRef.current?.open(e.currentTarget) }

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

  async function handleEmitTicket() {
    if (!activeEventoId || ticketBusy) return
    setTicketBusy(true)
    setTicketError('')
    try {
      const { entrada } = await createEntrada(activeEventoId)
      const { url, qrDataUrl } = await renderEntranceQr(entrada.token)
      setTicketQr({ entrada, url, qr: qrDataUrl })
    } catch (err) {
      setTicketError(err.message || 'No se pudo generar la entrada QR')
    } finally {
      setTicketBusy(false)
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
          desc: ev.lugar
            ? `${ev.lugar} · ${new Date(ev.fecha_hora).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}`
            : '',
          img: ev.imagen_url || SHANE_IMAGES[i % SHANE_IMAGES.length],
        }))
      : SHANE_ITEMS.map((item, i) => ({
          key: `demo-${i}`,
          id: null,
          ownerId: null,
          estado: null,
          title: item.title,
          desc: item.desc,
          img: SHANE_IMAGES[i % SHANE_IMAGES.length],
        }))

  const search = normalizeText(query)
  const items = search
    ? allItems.filter((item) => normalizeText(item.title).includes(search))
    : allItems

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
                className="grid__item"
                role="img"
                aria-labelledby={`shane-cap-${i}`}
                data-evento-id={item.id ?? ''}
                data-evento-estado={item.estado ?? ''}
                onClick={handleItemClick}
              >
                <a
                  href="#"
                  className="yatch-card group"
                  data-id={item.id ?? ''}
                  onClick={(e) => {
                    e.preventDefault()
                    handleItemClick(e)
                  }}
                >
                  <div className="yatch-card-media">
                    <picture>
                      <source srcSet={item.img} type="image/avif" />
                      <source srcSet={item.img} type="image/webp" />
                      <img
                        src={item.img}
                        alt={item.title}
                        className="yacht-card-image"
                        loading="lazy"
                        decoding="async"
                      />
                    </picture>
                  </div>
                  <div className="yatch-card-overlay">
                    <button
                      type="button"
                      className="yacht-fav-btn"
                      aria-label="Add to Favorites"
                      onClick={(e) => e.preventDefault()}
                    >
                      <span className="yacht-fav-icon">♥</span>
                      <span className="yacht-fav-text">Add to Favorites</span>
                    </button>
                    <div className="yatch-card-bottom">
                      <div className="yatch-card-info">
                        <div className="yatch-card-location">
                          <img
                            src="/img/flags/hr.svg"
                            alt=""
                            width="24"
                            height="24"
                            className="yatch-card-flag"
                          />
                          <span>{item.desc?.split(' · ')[0] || item.desc}</span>
                        </div>
                        <p className="yatch-card-title">
                          <b>{item.title}</b>
                        </p>
                        <p className="yatch-card-meta">{item.desc?.includes(' · ') ? item.desc.split(' · ')[1] : item.desc}</p>
                      </div>
                      <div className="yatch-card-price">
                        <div className="yatch-card-price-col">
                          <span className="yatch-card-from">from</span>
                          <p className="yatch-card-price-row">
                            <b className="yatch-card-price-main">90</b>
                            <span className="yatch-card-price-side">
                              <span className="yatch-card-price-currency">000 €</span>
                              <small className="yatch-card-price-period">/week</small>
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </a>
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
              <div className="lolla-right">
                <div className="lolla-n">N° ENTRADA:</div>
                <div className="lolla-num">—</div>
                <div className="lolla-barcode" aria-hidden="true" />
                <div className="lolla-scissors">✂</div>
              </div>
            </div>
            <div className="lolla-stage">
              <div className="lolla-stage-img" />
              <div className="lolla-access">ACCESS</div>
            </div>
            <div className="lolla-footer">
              {activeEventoId && activeEstado === 'publicado' && user?.rol !== 'staff' ? (
                <button
                  type="button"
                  className="lolla-reserva"
                  style={{ border: 'none', cursor: 'pointer' }}
                  disabled={ticketBusy}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEmitTicket()
                  }}
                >
                  {ticketBusy ? 'GENERANDO QR…' : '★ OBTENER ENTRADA QR ★'}
                </button>
              ) : (
                <span className="lolla-reserva">★ RESERVA TU ENTRADA ★</span>
              )}
              <span className="lolla-cut">✂</span>
            </div>
            {ticketError && (
              <p className="event-edit-modal__error" style={{ textAlign: 'center', margin: '4px 0 0' }}>
                {ticketError}
              </p>
            )}
            {ticketQr && (
              <div
                style={{
                  marginTop: 8,
                  padding: 12,
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(184, 255, 106, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <img
                  src={ticketQr.qr}
                  alt="Código QR de la entrada"
                  style={{ width: 96, height: 96, borderRadius: 10, background: '#fff', padding: 4 }}
                />
                <div style={{ flex: 1, minWidth: 140 }}>
                  <div style={{ fontSize: 11, color: '#b8ff6a', fontWeight: 700, textTransform: 'uppercase' }}>
                    Entrada emitida · {ticketQr.entrada.status}
                  </div>
                  <div style={{ fontSize: 11, color: '#ccc', wordBreak: 'break-all', margin: '4px 0 8px' }}>
                    {ticketQr.url}
                  </div>
                  <button
                    type="button"
                    className="btn-glass"
                    style={{ padding: '5px 12px', fontSize: 11 }}
                    onClick={() => {
                      apiRef.current?.close()
                      if (onNavigate) onNavigate(`/entrada/${ticketQr.entrada.token}`)
                      else window.location.assign(`/entrada/${ticketQr.entrada.token}`)
                    }}
                  >
                    Abrir QR en puerta →
                  </button>
                </div>
              </div>
            )}
          </div>
        </figcaption>
      </figure>
      {editTarget && (
        <ImageEditModal
          evento={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null)
            onImagenUpdated()
          }}
        />
      )}
      {createOpen && (
        <CreateEventoModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false)
            onEventosUpdated()
          }}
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

const HOME_TILT_MAX = 14

const FAQ_ITEMS = [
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

        <div className="dash-faq__list">
          {FAQ_ITEMS.map((item, idx) => {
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
    </section>
  )
}

function TiltFooter() {
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glare: 0, glareX: 50, glareY: 50 })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = null

    function onMove(e) {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width
      const py = (e.clientY - r.top) / r.height
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setTilt({
          rx: (0.5 - py) * HOME_TILT_MAX,
          ry: (px - 0.5) * HOME_TILT_MAX,
          glare: 1,
          glareX: px * 100,
          glareY: py * 100,
        })
      })
    }

    function onLeave() {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setTilt({ rx: 0, ry: 0, glare: 0, glareX: 50, glareY: 50 }))
    }

    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    return () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section
      ref={ref}
      className="dash-footer tilt-card"
      style={{ '--rx': `${tilt.rx}deg`, '--ry': `${tilt.ry}deg` }}
    >
      <img className="tilt-image" src="/Diseños/footer.jpg" alt="Cierre Time QR" draggable="false" />
      <span
        className="tilt-glare"
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.28), transparent 55%)`,
          opacity: tilt.glare,
        }}
      />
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

        <TiltFooter />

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
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="social-btn social-btn--instagram">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /></svg>
              </a>
              <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="social-btn social-btn--x">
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