import { useEffect, useMemo, useRef, useState } from 'react'
import AdminNav from './AdminNav'
import EventPreviewPanel from './EventPreviewPanel'
import CheckoutModal from './CheckoutModal'
import EventServicesCards from './EventServicesCards'
import { SHANE_IMAGES } from './shaneImages'
import { listEventos } from '../api/client'
import { eventoMapsQuery } from '../utils/maps'
import { openMapModal } from '../utils/mapModalStore'
import './styles/dashboard.css'
import './styles/god.css'
import './styles/modal-bass.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Billetera', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const DOW = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']

const pad = (n) => String(n).padStart(2, '0')
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const todayKey = () => dayKey(new Date())

function parseLocal(fechaHora) {
  const d = new Date(fechaHora)
  return Number.isNaN(d.getTime()) ? null : d
}

// ── Imágenes por día (solo admin / organizer pueden editar) ──
// Persistencia local por navegador. Si se quiere compartida entre
// usuarios hay que llevarlo al backend (ej. tabla calendario_dia).
const DAY_IMG_KEY = 'timeqr_cal_day_images_v1'

function loadDayImages() {
  try {
    const raw = localStorage.getItem(DAY_IMG_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function resizeImageFile(file, maxSide = 640, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/jpeg', quality))
      } catch (err) {
        URL.revokeObjectURL(url)
        reject(err)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen'))
    }
    img.src = url
  })
}

// ── Eventos de demostración de respaldo para el efecto Stacked Cards / Parallax ──
// Si el mes tiene pocos o ningún evento cargado en el backend, completamos la
// cascada visual para que el storytelling cinemático siempre luzca completo.
const DEMO_STACK_TEMPLATES = [
  {
    tag: 'Destacado · Apertura',
    nombre: 'Gala Inmersiva & Mapping 3D',
    lugar: 'Domo Central · Sala Principal',
    dayOffset: 3,
    hour: '21:00',
    estado: 'publicado',
    desc: 'Experiencia audiovisual con capas superpuestas, proyección inmersiva y acreditación QR instantánea en puerta.',
  },
  {
    tag: 'Festival · Escenario Norte',
    nombre: 'Sunset Sessions & Visual Art',
    lugar: 'Terraza Mirador · Río',
    dayOffset: 8,
    hour: '18:30',
    estado: 'publicado',
    desc: 'Recorrido sonoro y visual al atardecer con gastronomía de autor y sectores VIP integrados.',
  },
  {
    tag: 'Conferencia · Innovación',
    nombre: ' Creative Tech & Design Summit',
    lugar: 'Centro de Convenciones · Pabellón A',
    dayOffset: 14,
    hour: '10:00',
    estado: 'publicado',
    desc: 'Encuentro de estudios creativos, diseño interactivo, motion graphics y experiencias web de vanguardia.',
  },
  {
    tag: 'Noche Especial · Club',
    nombre: 'Némesis Afterhours · Edición Vinyl',
    lugar: 'Galpón Cultural Sur',
    dayOffset: 19,
    hour: '23:30',
    estado: 'publicado',
    desc: 'Producción lumínica cinemática en tres niveles con control de acceso criptográfico sin filas.',
  },
  {
    tag: 'Exposición · Cierre de Mes',
    nombre: 'Simbiosis: Luz, Espacio y Movimiento',
    lugar: 'Museo de Arte Contemporáneo',
    dayOffset: 25,
    hour: '19:00',
    estado: 'publicado',
    desc: 'Instalaciones cinéticas que reaccionan al recorrido del público mediante sensores y narrativa espacial.',
  },
]

const clamp01 = (v) => Math.min(1, Math.max(0, v))

export default function CalendarioView({ user, onLogout, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Billetera' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const now = new Date()
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [eventos, setEventos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(todayKey())
  // Solo organizadores y admin pueden poner/quitar imágenes de los días.
  const canEditDayImage = user?.rol === 'admin' || user?.rol === 'organizer'
  const [dayImages, setDayImages] = useState(loadDayImages)
  const [imgError, setImgError] = useState('')
  const [imgBusy, setImgBusy] = useState(false)
  const [imgTarget, setImgTarget] = useState(null)
  const fileRef = useRef(null)
  // Vista previa de un evento (modal nuevo, igual que en Eventos).
  const [previewItem, setPreviewItem] = useState(null)
  const [checkoutEv, setCheckoutEv] = useState(null)
  const previewPrecio = previewItem ? Number(previewItem.precio || 0) : 0

  useEffect(() => {
    if (!previewItem && !checkoutEv) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [previewItem, checkoutEv])

  function openPreview(ev) {
    if (!ev) return
    const d = parseLocal(ev.fecha_hora)
    setPreviewItem({
      id: ev.id,
      title: ev.nombre,
      img: ev.imagen_url || SHANE_IMAGES[(Number(ev.id) || 0) % SHANE_IMAGES.length],
      day: d ? d.getDate() : '—',
      month: d ? d.toLocaleDateString('es-AR', { month: 'long' }) : '',
      year: d ? d.getFullYear() : '',
      desc: ev.lugar || 'Lugar por confirmar',
      direccion: ev.direccion || '',
      description: ev.descripcion || '',
      precio: Number(ev.precio || 0),
      raw: ev,
    })
  }
  function closePreview() {
    setPreviewItem(null)
  }
  function closeCheckout() {
    setCheckoutEv(null)
  }
  function handlePreviewPagarTicket(item) {
    closePreview()
    if (item?.raw) setCheckoutEv(item.raw)
  }
  function handlePreviewCatering(item) {
    closePreview()
    const path = `/catering?evento=${item?.id || ''}`
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }
  function handlePreviewEstacionamiento(item) {
    closePreview()
    const path = `/estacionamientos?evento=${item?.id || ''}`
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

  useEffect(() => {
    try {
      localStorage.setItem(DAY_IMG_KEY, JSON.stringify(dayImages))
    } catch {
      // cuota llena: se sigue mostrando en memoria
    }
  }, [dayImages])

  function openImagePicker(dayKeyValue) {
    if (!canEditDayImage) return
    setImgTarget(dayKeyValue)
    setImgError('')
    // el input se dispara en el siguiente tick para que el state asiente
    window.setTimeout(() => fileRef.current?.click(), 0)
  }

  async function onImageFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !imgTarget) return
    if (!canEditDayImage) {
      setImgError('Solo organizadores y admin pueden poner imágenes')
      return
    }
    if (!file.type.startsWith('image/')) {
      setImgError('Solo se permiten imágenes')
      return
    }
    setImgBusy(true)
    setImgError('')
    try {
      const dataUrl = await resizeImageFile(file)
      setDayImages((prev) => ({ ...prev, [imgTarget]: dataUrl }))
    } catch {
      setImgError('No se pudo procesar la imagen')
    } finally {
      setImgBusy(false)
      setImgTarget(null)
    }
  }

  function removeDayImage(dayKeyValue) {
    if (!canEditDayImage) return
    setDayImages((prev) => {
      const next = { ...prev }
      delete next[dayKeyValue]
      return next
    })
  }

  useEffect(() => {
    let alive = true
    listEventos()
      .then((res) => {
        if (alive) setEventos(res.eventos ?? [])
      })
      .catch(() => {
        if (alive) setEventos([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const byDay = useMemo(() => {
    const map = new Map()
    for (const ev of eventos) {
      const d = parseLocal(ev.fecha_hora)
      if (!d) continue
      const key = dayKey(d)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(ev)
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora))
    }
    return map
  }, [eventos])

  const cells = useMemo(() => {
    const { year, month } = cursor
    const first = new Date(year, month, 1)
    const offset = (first.getDay() + 6) % 7 // lunes primero
    const start = new Date(year, month, 1 - offset)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return { date: d, key: dayKey(d), inMonth: d.getMonth() === month }
    })
  }, [cursor])

  const monthLabel = new Date(cursor.year, cursor.month, 1)
    .toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    .replace(/^./, (c) => c.toUpperCase())

  function moveMonth(delta) {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  function goToday() {
    const d = new Date()
    setCursor({ year: d.getFullYear(), month: d.getMonth() })
    setSelected(todayKey())
  }

  const monthCount = cells.filter((c) => c.inMonth && byDay.has(c.key)).reduce((acc, c) => acc + byDay.get(c.key).length, 0)
  const upcoming = useMemo(() => {
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    const limit = new Date(t)
    limit.setDate(limit.getDate() + 7)
    return eventos.filter((ev) => {
      const d = parseLocal(ev.fecha_hora)
      return d && d >= t && d <= limit
    }).length
  }, [eventos])

  // ── Tarjetas para el Hero Slider / Stacked Cards / Acordeón Visual ──
  // Toma primero los eventos reales del mes visible; si faltan para armar
  // la pila en cascada (mínimo 5 cartas), suma otros eventos o demos del mes.
  const stackedCards = useMemo(() => {
    const monthEvents = cells
      .filter((c) => c.inMonth && byDay.has(c.key))
      .flatMap((c) =>
        (byDay.get(c.key) ?? []).map((ev) => ({
          ev,
          date: parseLocal(ev.fecha_hora) || c.date,
          key: c.key,
        })),
      )

    const items = []
    const usedIds = new Set()

    for (const entry of monthEvents) {
      if (usedIds.has(entry.ev.id)) continue
      usedIds.add(entry.ev.id)
      const i = items.length
      const cover =
        dayImages[entry.key] ||
        entry.ev.imagen_url ||
        SHANE_IMAGES[(Number(entry.ev.id) || i) % SHANE_IMAGES.length]
      items.push({
        id: String(entry.ev.id),
        indexLabel: pad(i + 1),
        dayKey: entry.key,
        dayNum: pad(entry.date.getDate()),
        dowLabel: entry.date.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
        monthShort: entry.date.toLocaleDateString('es-AR', { month: 'short' }).replace('.', ''),
        timeLabel: entry.date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
        tag: entry.ev.estado === 'borrador' ? 'Borrador · Pre-estreno' : 'Evento confirmado',
        nombre: entry.ev.nombre,
        lugar: entry.ev.lugar || 'Predio Central TimeQR',
        direccion: entry.ev.direccion || '',
        estado: entry.ev.estado ?? 'publicado',
        desc:
          entry.ev.descripcion ||
          `Acceso acreditado mediante código QR dinámico en ${entry.ev.lugar || 'el predio'}. Deslizá o abrí la ficha para ver el ticket.`,
        imagen: cover,
        rawEvent: entry.ev,
      })
    }

    // Completar hasta 5 tarjetas en cascada para que el efecto Stacked Cards + Parallax
    // (estilo huymai.co) siempre despliegue un abanico completo.
    let demoIdx = 0
    while (items.length < 5 && demoIdx < DEMO_STACK_TEMPLATES.length) {
      const tpl = DEMO_STACK_TEMPLATES[demoIdx]
      demoIdx += 1
      const i = items.length
      const d = new Date(cursor.year, cursor.month, tpl.dayOffset)
      const [hh, mm] = tpl.hour.split(':').map(Number)
      d.setHours(hh || 20, mm || 0, 0, 0)
      const k = dayKey(d)
      const img = dayImages[k] || SHANE_IMAGES[(i + cursor.month) % SHANE_IMAGES.length]
      const syntheticEv = {
        id: `demo-cal-${cursor.year}-${cursor.month}-${i + 1}`,
        nombre: tpl.nombre,
        lugar: tpl.lugar,
        fecha_hora: d.toISOString(),
        estado: tpl.estado,
        imagen_url: img,
      }
      items.push({
        id: syntheticEv.id,
        indexLabel: pad(i + 1),
        dayKey: k,
        dayNum: pad(d.getDate()),
        dowLabel: d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', ''),
        monthShort: d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', ''),
        timeLabel: tpl.hour,
        tag: tpl.tag,
        nombre: tpl.nombre,
        lugar: tpl.lugar,
        estado: tpl.estado,
        desc: tpl.desc,
        imagen: img,
        rawEvent: syntheticEv,
      })
    }

    return items
  }, [cells, byDay, dayImages, cursor.year, cursor.month])

  // ── Estado interactivo del Acordeón Visual / Hero Slider ──
  const [activeCardIdx, setActiveCardIdx] = useState(0)
  const wheelLockRef = useRef(0)

  // Refs para Parallax Scrolling, Despliegue Central y Stacked Cards
  const sceneRef = useRef(null)
  const heroStageRef = useRef(null)
  const stackSectionRef = useRef(null)
  const stackCardRefs = useRef([])
  const calGridSectionRef = useRef(null)
  const accordionRef = useRef(null)

  const safeActiveIdx = stackedCards.length > 0 ? Math.min(activeCardIdx, stackedCards.length - 1) : 0

  // ── Interacción con rueda del ratón sobre el Acordeón Visual (sin clic necesario) ──
  useEffect(() => {
    const el = accordionRef.current
    if (!el || stackedCards.length <= 1) return

    function onWheel(e) {
      // Si el usuario gira la rueda sobre el acordeón y aún quedan cartas por recorrer
      // en esa dirección, deslizamos fluidamente entre cartas apiladas.
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(delta) < 8) return
      const dir = delta > 0 ? 1 : -1

      const canAdvance =
        (dir > 0 && safeActiveIdx < stackedCards.length - 1) ||
        (dir < 0 && safeActiveIdx > 0)

      if (!canAdvance) return

      e.preventDefault()
      const nowTs = performance.now()
      if (nowTs - wheelLockRef.current < 260) return
      wheelLockRef.current = nowTs

      setActiveCardIdx((prev) => {
        const next = Math.min(stackedCards.length - 1, Math.max(0, prev + dir))
        const target = stackedCards[next]
        if (target?.dayKey) setSelected(target.dayKey)
        return next
      })
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [safeActiveIdx, stackedCards])

  // ── Motor de Parallax Scrolling + Capas Superpuestas + Scroll Storytelling ──
  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    let rafId = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function updateScrollStory() {
      rafId = 0
      const vh = window.innerHeight || 1
      const scrollY = window.scrollY || window.pageYOffset || 0

      if (reduced) {
        scene.style.setProperty('--cal-scroll-y', '0px')
        scene.style.setProperty('--cal-hero-unfold', '1')
        scene.style.setProperty('--cal-grid-reveal', '1')
        return
      }

      scene.style.setProperty('--cal-scroll-y', `${scrollY.toFixed(1)}px`)

      // 1) Hero Slider / Central Container Unfold (despliegue desde el centro al scrollear)
      const heroEl = heroStageRef.current
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect()
        const progress = clamp01((vh * 0.78 - rect.top) / (vh * 0.68))
        heroEl.style.setProperty('--unfold', progress.toFixed(4))
        const exitProgress = clamp01(-rect.top / ( rect.height || vh ))
        heroEl.style.setProperty('--hero-exit', exitProgress.toFixed(4))
      }

      // 2) Stacked Cards en cascada vertical (escala, profundidad 3D, parallax interno de imagen)
      const cards = stackCardRefs.current
      for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i]
        if (!card) continue
        const rect = card.getBoundingClientRect()
        const stickyTop = 92 + i * 22

        // Progreso de entrada de la tarjeta desde abajo hacia su punto sticky
        const enterRaw = clamp01((vh - rect.top) / (vh - stickyTop + 120))
        // Cuánto la siguiente tarjeta ya se apiló encima de esta
        let overlap = 0
        const nextCard = cards[i + 1]
        if (nextCard) {
          const nextRect = nextCard.getBoundingClientRect()
          const nextStickyTop = 92 + (i + 1) * 22
          const dist = nextRect.top - nextStickyTop
          overlap = clamp01(1 - dist / (vh * 0.55))
        }

        const scale = 1 - overlap * 0.055
        const translateY = -overlap * 18
        const rotateX = overlap * -3.5
        const brightness = 1 - overlap * 0.28
        const imgShift = (rect.top / vh - 0.5) * -42

        card.style.setProperty('--stack-enter', enterRaw.toFixed(3))
        card.style.setProperty('--stack-overlap', overlap.toFixed(3))
        card.style.setProperty('--stack-scale', scale.toFixed(4))
        card.style.setProperty('--stack-y', `${translateY.toFixed(1)}px`)
        card.style.setProperty('--stack-rx', `${rotateX.toFixed(2)}deg`)
        card.style.setProperty('--stack-bright', brightness.toFixed(3))
        card.style.setProperty('--img-parallax', `${imgShift.toFixed(1)}px`)
      }

      // 3) Scroll Storytelling para la grilla mensual del calendario
      const calEl = calGridSectionRef.current
      if (calEl) {
        const rect = calEl.getBoundingClientRect()
        const reveal = clamp01((vh * 0.92 - rect.top) / (vh * 0.55))
        calEl.style.setProperty('--cal-reveal', reveal.toFixed(4))
      }
    }

    function onScroll() {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollStory)
    }

    function onMouseMove(e) {
      if (reduced) return
      const mx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2
      const my = (e.clientY / (window.innerHeight || 1) - 0.5) * 2
      scene.style.setProperty('--cal-mx', mx.toFixed(3))
      scene.style.setProperty('--cal-my', my.toFixed(3))
    }

    updateScrollStory()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('mousemove', onMouseMove, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('mousemove', onMouseMove)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [stackedCards.length, loading])

  function focusDayOnGrid(dayKeyValue, evToPreview, sourceEl) {
    setSelected(dayKeyValue)
    if (evToPreview) {
      openPreview(evToPreview)
    } else {
      calGridSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <main className="dash-wrap cal-parallax-scene" ref={sceneRef}>
      <div className="dash-bg cal-parallax-bg" aria-hidden="true">
        <span className="rondel rondel-1 cal-layer-slow" />
        <span className="rondel rondel-2 cal-layer-mid" />
        <span className="rondel rondel-3 cal-layer-fast" />
        <span className="cal-ambient-orb cal-ambient-orb--a" />
        <span className="cal-ambient-orb cal-ambient-orb--b" />
      </div>

      <AdminNav
        items={navItems}
        onNavigate={onNavigate}
        invertLinks
        actions={
          <>
            {onOpenPalette && (
              <button className="lux-kbd" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
                ⌘K
              </button>
            )}
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </>
        }
      />

      <section className="dash-main cal-story-main">
        {/* ── Barra superior y selector de mes con profundidad Parallax ── */}
        <div className="topbar cal-topbar-parallax">
          <div className="topbar-title">
            <span className="cal-eyebrow">Scroll Storytelling · Parallax &amp; Stacked Cards</span>
            <h1>Calendario</h1>
            <p>Eventos del mes, semana a semana</p>
          </div>
          <div className="cal-nav">
            <button type="button" className="btn-glass" onClick={() => moveMonth(-1)} aria-label="Mes anterior">‹</button>
            <button type="button" className="btn-glass" onClick={goToday}>Hoy</button>
            <button type="button" className="btn-glass" onClick={() => moveMonth(1)} aria-label="Mes siguiente">›</button>
          </div>
        </div>

        <div className="catering__stats cal-stats-parallax">
          <div className="catering__stat cal-stat-depth" style={{ '--depth-i': 0 }}>
            <p className="catering__stat-value">{monthLabel}</p>
            <p className="catering__stat-label">Mes visible</p>
          </div>
          <div className="catering__stat cal-stat-depth" style={{ '--depth-i': 1 }}>
            <p className="catering__stat-value">{monthCount}</p>
            <p className="catering__stat-label">Eventos este mes</p>
          </div>
          <div className="catering__stat cal-stat-depth" style={{ '--depth-i': 2 }}>
            <p className="catering__stat-value">{upcoming}</p>
            <p className="catering__stat-label">Próximos 7 días</p>
          </div>
        </div>

        {/* Seccion 1 ocultada a pedido: solo se deja el acordeon visual */}
        {false && (
        <section
          className="cal-hero-stage"
          ref={heroStageRef}
          aria-label="Presentación cinemática de eventos del mes"
        >
          <div className="cal-hero-watermark" aria-hidden="true">
            <span>{monthLabel}</span>
          </div>

          <div className="cal-hero-copy">
            <p className="cal-story-kicker">01 / Capas Superpuestas &amp; Despliegue Parallax</p>
            <h2 className="cal-story-heading">
              Agenda inmersiva de <em>{monthLabel}</em>
            </h2>
            <p className="cal-story-lead">
              Deslizá la rueda del ratón o hacé scroll para desplegar las fichas desde el núcleo central,
              recorrer las tarjetas apiladas en cascada y explorar la grilla mensual.
            </p>
          </div>

          {/* Contenedor central de cartas que se abren en abanico 3D con el scroll y el cursor */}
          <div className="cal-unfold-hub" role="list" aria-label="Abanico de eventos destacados">
            {stackedCards.slice(0, 5).map((card, idx, arr) => {
              const centerOffset = idx - (arr.length - 1) / 2
              const isFocused = idx === safeActiveIdx
              return (
                <article
                  key={card.id}
                  role="listitem"
                  className={`cal-unfold-card${isFocused ? ' is-active' : ''}`}
                  style={{
                    '--fan-offset': centerOffset,
                    '--fan-abs': Math.abs(centerOffset),
                    '--fan-z': arr.length - Math.abs(centerOffset),
                  }}
                  onMouseEnter={() => {
                    setActiveCardIdx(idx)
                    setSelected(card.dayKey)
                  }}
                  onClick={(e) => focusDayOnGrid(card.dayKey, card.rawEvent, e.currentTarget)}
                >
                  <div
                    className="cal-unfold-card__media"
                    style={{ backgroundImage: `url(${card.imagen})` }}
                  />
                  <div className="cal-unfold-card__veil" />
                  <header className="cal-unfold-card__top">
                    <span className="cal-unfold-card__num">{card.indexLabel}</span>
                    <span className="cal-unfold-card__date">
                      {card.dayNum} {card.monthShort}
                    </span>
                  </header>
                  <footer className="cal-unfold-card__bottom">
                    <span className="cal-unfold-card__tag">{card.tag}</span>
                    <h3 className="cal-unfold-card__title">{card.nombre}</h3>
                    <p className="cal-unfold-card__place">
                      {card.lugar ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            openMapModal(eventoMapsQuery(card), card.lugar)
                          }}
                          style={{ color: 'inherit', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}
                          title="Ver mapa"
                        >
                          {card.lugar}
                        </button>
                      ) : card.lugar}
                    </p>
                  </footer>
                </article>
              )
            })}
          </div>

          {/* ── 2. ACORDEÓN VISUAL INTERACTIVO (Rueda del ratón / Hover sin clics tradicionales) ── */}
          <div className="cal-accordion-wrap">
            <div className="cal-accordion-header">
              <span className="cal-story-kicker">02 / Acordeón Visual · Interacción con Rueda o Cursor</span>
              <span className="cal-accordion-counter">
                Ficha {pad(safeActiveIdx + 1)} / {pad(stackedCards.length)}
              </span>
            </div>

            <div
              className="cal-accordion-deck"
              ref={accordionRef}
              aria-label="Acordeón visual de eventos"
            >
              {stackedCards.map((card, idx) => {
                const isOpen = idx === safeActiveIdx
                return (
                  <article
                    key={`acc-${card.id}`}
                    className={`cal-acc-card${isOpen ? ' is-open' : ''}`}
                    style={{ '--acc-i': idx }}
                    onMouseEnter={() => {
                      setActiveCardIdx(idx)
                      setSelected(card.dayKey)
                    }}
                    onFocus={() => {
                      setActiveCardIdx(idx)
                      setSelected(card.dayKey)
                    }}
                    onClick={(e) => {
                      if (!isOpen) {
                        setActiveCardIdx(idx)
                        setSelected(card.dayKey)
                      } else {
                        focusDayOnGrid(card.dayKey, card.rawEvent, e.currentTarget)
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-expanded={isOpen}
                    aria-label={`${card.nombre}, ${card.dayNum} de ${card.monthShort}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        focusDayOnGrid(card.dayKey, card.rawEvent, e.currentTarget)
                      }
                    }}
                  >
                    <div
                      className="cal-acc-card__bg"
                      style={{ backgroundImage: `url(${card.imagen})` }}
                    />
                    <div className="cal-acc-card__overlay" />

                    {/* Lomo compacto visible cuando la ficha está plegada */}
                    <div className="cal-acc-card__spine">
                      <span className="cal-acc-card__index">{card.indexLabel}</span>
                      <span className="cal-acc-card__spine-title">{card.nombre}</span>
                      <span className="cal-acc-card__spine-date">
                        {card.dayNum} {card.monthShort}
                      </span>
                    </div>

                    {/* Contenido expandido de la ficha activa */}
                    <div className="cal-acc-card__body">
                      <div className="cal-acc-card__meta">
                        <span className="cal-acc-card__pill">{card.tag}</span>
                        <span className="cal-acc-card__time">
                          {card.dowLabel} {card.dayNum} {card.monthShort} · {card.timeLabel} hs
                        </span>
                      </div>
                      <h3 className="cal-acc-card__title">{card.nombre}</h3>
                      <p className="cal-acc-card__desc">{card.desc}</p>
                      <div className="cal-acc-card__footer">
                        <span className="cal-acc-card__venue">
                          📍{' '}
                          {card.lugar ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                openMapModal(eventoMapsQuery(card), card.lugar)
                              }}
                              style={{ color: 'inherit', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}
                              title="Ver mapa"
                            >
                              {card.lugar}
                            </button>
                          ) : card.lugar}
                        </span>
                        <span className="cal-acc-card__cta">Abrir vista previa →</span>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
        )}

        <section className="cal-month-grid" aria-label="Calendario mensual" style={{ margin: '2rem 0', backgroundImage: 'url(/calendar-bg.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: 16, padding: 16 }}>
          <h2 style={{ marginBottom: '1rem', fontSize: 28, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>Calendario del mes</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
            {DOW.map((d) => (
              <div key={d} style={{ textAlign: 'center', fontWeight: 800, fontSize: 16, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                {d}
              </div>
            ))}
            {cells.map((cell) => {
              const evs = byDay.get(cell.key) ?? []
              const hasEvent = evs.length > 0
              const img =
                dayImages[cell.key] ||
                (hasEvent ? evs[0]?.imagen_url : null)
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={(e) => {
                    setSelected(cell.key)
                    if (evs[0]) openPreview(evs[0], e.currentTarget)
                  }}
                  style={{
                    minHeight: 72,
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: img
                      ? `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url(${img}) center/cover`
                      : 'var(--panel-bg)',
                    color: img ? '#fff' : 'var(--text)',
                    fontWeight: 800,
                    textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                    cursor: 'pointer',
                    opacity: cell.inMonth ? 1 : 0.45,
                  }}
                >
                  {cell.date.getDate()}
                </button>
              )
            })}
          </div>
        </section>

        {/* ── 3. STACKED CARDS EN CASCADA (Scroll Storytelling cinemático) ── */}
        {false && (
        <section
          className="cal-stack-section"
          ref={stackSectionRef}
          aria-label="Tarjetas apiladas en cascada"
        >
          <div className="cal-stack-intro">
            <span className="cal-story-kicker">03 / Stacked Cards · Cascada en Scroll</span>
            <h2 className="cal-stack-heading">Recorrido cronológico en capas</h2>
            <p className="cal-stack-sub">
              Al desplazarte hacia abajo, cada tarjeta se desliza y apila fluidamente sobre la anterior
              con perspectiva tridimensional.
            </p>
          </div>

          <div className="cal-stack-list">
            {stackedCards.map((card, idx) => (
              <article
                key={`stack-${card.id}`}
                ref={(el) => {
                  stackCardRefs.current[idx] = el
                }}
                className={`cal-stack-card${selected === card.dayKey ? ' is-selected' : ''}`}
                style={{
                  '--card-index': idx,
                  '--cards-total': stackedCards.length,
                }}
                onClick={(e) => focusDayOnGrid(card.dayKey, card.rawEvent, e.currentTarget)}
              >
                <div className="cal-stack-card__inner">
                  <div className="cal-stack-card__visual">
                    <div
                      className="cal-stack-card__img"
                      style={{ backgroundImage: `url(${card.imagen})` }}
                    />
                    <span className="cal-stack-card__date-badge">
                      <strong>{card.dayNum}</strong>
                      <small>{card.monthShort}</small>
                    </span>
                  </div>

                  <div className="cal-stack-card__content">
                    <div className="cal-stack-card__top">
                      <span className="cal-stack-card__step">
                        CAPA {card.indexLabel} / {pad(stackedCards.length)}
                      </span>
                      <span className={`cal-stack-card__status cal-stack-card__status--${card.estado}`}>
                        {card.estado}
                      </span>
                    </div>

                    <span className="cal-stack-card__kicker">{card.tag}</span>
                    <h3 className="cal-stack-card__title">{card.nombre}</h3>
                    <p className="cal-stack-card__desc">{card.desc}</p>

                    <div className="cal-stack-card__info">
                      <div>
                        <span>Horario</span>
                        <strong>{card.dowLabel} · {card.timeLabel} hs</strong>
                      </div>
                      <div>
                        <span>Ubicación</span>
                        <strong>
                          {card.lugar ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                openMapModal(eventoMapsQuery(card), card.lugar)
                              }}
                              style={{ color: 'inherit', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}
                              title="Ver mapa"
                            >
                              {card.lugar}
                            </button>
                          ) : card.lugar}
                        </strong>
                      </div>
                    </div>

                    <div className="cal-stack-card__actions">
                      <button
                        type="button"
                        className="btn-glass cal-stack-card__btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          focusDayOnGrid(card.dayKey, card.rawEvent, e.currentTarget)
                        }}
                      >
                        Ver ticket del evento
                      </button>
                      <button
                        type="button"
                        className="cal-stack-card__link"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelected(card.dayKey)
                          calGridSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                        }}
                      >
                        Ir al día {card.dayNum} ↓
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
        )}


      </section>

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
                <p className="tagline">NOT A CLUB. A FREQUENCY.</p>
                <p className="details">
                  {previewItem.day !== '—' ? `${previewItem.day} de ${previewItem.month} de ${previewItem.year} · ` : ''}
                  {previewItem.desc && previewItem.desc !== 'Lugar por confirmar' ? (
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
                Precio de la entrada: ${previewPrecio.toLocaleString('es-AR')}
              </p>
            )}
            <EventServicesCards
              onTicket={() => handlePreviewPagarTicket(previewItem)}
              onCatering={() => handlePreviewCatering(previewItem)}
              onParking={() => handlePreviewEstacionamiento(previewItem)}
              tieneCatering={Boolean(previewItem?.raw?.tiene_catering)}
              tieneEstacionamiento={Boolean(previewItem?.raw?.tiene_estacionamiento)}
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
                </div>
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal
        open={Boolean(checkoutEv)}
        onClose={closeCheckout}
        evento={checkoutEv}
      />


    </main>
  )
}
