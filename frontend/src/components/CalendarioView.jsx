import { useEffect, useMemo, useRef, useState } from 'react'
import AdminNav from './AdminNav'
import EventPreviewPanel from './EventPreviewPanel'
import { SHANE_IMAGES } from './shaneImages'
import { listEventos } from '../api/client'
import './styles/dashboard.css'
import './styles/god.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Entradas', href: '/entradas', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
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

export default function CalendarioView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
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
  // Vista previa de un evento con el efecto del dashboard (panel + movers).
  const [preview, setPreview] = useState(null)

  function openPreview(ev, sourceEl) {
    if (!ev) return
    setPreview({
      ev,
      imagen: ev.imagen_url || SHANE_IMAGES[(Number(ev.id) || 0) % SHANE_IMAGES.length],
      sourceEl,
    })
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

  const selectedList = byDay.get(selected) ?? []
  const selectedLabel = (() => {
    const [y, m, day] = selected.split('-').map(Number)
    return new Date(y, m - 1, day).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  })()

  return (
    <main className="dash-wrap">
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

      <section className="dash-main">
        <div className="topbar">
          <div className="topbar-title">
            <h1>Calendario</h1>
            <p>Eventos del mes, semana a semana</p>
          </div>
          <div className="cal-nav">
            <button type="button" className="btn-glass" onClick={() => moveMonth(-1)} aria-label="Mes anterior">‹</button>
            <button type="button" className="btn-glass" onClick={goToday}>Hoy</button>
            <button type="button" className="btn-glass" onClick={() => moveMonth(1)} aria-label="Mes siguiente">›</button>
          </div>
        </div>

        <div className="catering__stats">
          <div className="catering__stat">
            <p className="catering__stat-value">{monthLabel}</p>
            <p className="catering__stat-label">Mes visible</p>
          </div>
          <div className="catering__stat">
            <p className="catering__stat-value">{monthCount}</p>
            <p className="catering__stat-label">Eventos este mes</p>
          </div>
          <div className="catering__stat">
            <p className="catering__stat-value">{upcoming}</p>
            <p className="catering__stat-label">Próximos 7 días</p>
          </div>
        </div>

        <div className="catering__card cal-card">
          {loading ? (
            <p className="catering__desc">Cargando eventos…</p>
          ) : (
            <>
              <div className="cal-grid cal-grid--dow" aria-hidden="true">
                {DOW.map((d) => (
                  <span key={d} className="cal-dow">{d}</span>
                ))}
              </div>
              <div className="cal-grid" role="grid" aria-label={`Calendario de ${monthLabel}`}>
                {cells.map((cell) => {
                  const list = byDay.get(cell.key) ?? []
                  const isToday = cell.key === todayKey()
                  const cover = dayImages[cell.key]
                  return (
                    <div
                      key={cell.key}
                      className={[
                        'cal-day-wrap',
                        cell.inMonth ? '' : 'cal-day-wrap--outside',
                      ].join(' ')}
                    >
                      <button
                        type="button"
                        role="gridcell"
                        aria-label={`${cell.date.toLocaleDateString('es-AR')}${list.length ? `, ${list.length} evento(s)` : ''}`}
                        aria-pressed={selected === cell.key}
                        className={[
                          'cal-day',
                          cell.inMonth ? '' : 'cal-day--outside',
                          isToday ? 'cal-day--today' : '',
                          selected === cell.key ? 'cal-day--selected' : '',
                          cover ? 'cal-day--has-img' : '',
                        ].join(' ')}
                        onClick={() => setSelected(cell.key)}
                      >
                        {cover && (
                          <span
                            className="cal-day-bg"
                            aria-hidden="true"
                            style={{ backgroundImage: `url(${cover})` }}
                          />
                        )}
                        <span className="cal-day-num">{cell.date.getDate()}</span>
                        <span className="cal-chips">
                          {list.slice(0, 2).map((ev) => (
                            <span
                              key={ev.id}
                              role="button"
                              tabIndex={0}
                              className={`cal-chip cal-chip--${ev.estado ?? 'publicado'}`}
                              title={`Ver ${ev.nombre}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelected(cell.key)
                                openPreview(ev, e.currentTarget)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  setSelected(cell.key)
                                  openPreview(ev, e.currentTarget)
                                }
                              }}
                            >
                              {ev.nombre}
                            </span>
                          ))}
                          {list.length > 2 && <span className="cal-more">+{list.length - 2} más</span>}
                        </span>
                      </button>
                      {canEditDayImage && (
                        <span className="cal-day-tools">
                          <button
                            type="button"
                            className="cal-day-imgbtn"
                            title={cover ? 'Cambiar imagen del día' : 'Poner imagen al día'}
                            aria-label={`${cover ? 'Cambiar imagen del' : 'Poner imagen al'} día ${cell.date.toLocaleDateString('es-AR')}`}
                            disabled={imgBusy}
                            onClick={(e) => {
                              e.stopPropagation()
                              openImagePicker(cell.key)
                            }}
                          >
                            {cover ? '🖼︎' : '📷'}
                          </button>
                          {cover && (
                            <button
                              type="button"
                              className="cal-day-imgbtn cal-day-imgbtn--del"
                              title="Quitar imagen del día"
                              aria-label={`Quitar imagen del día ${cell.date.toLocaleDateString('es-AR')}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                removeDayImage(cell.key)
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                aria-hidden="true"
                tabIndex={-1}
                onChange={onImageFile}
              />
              {imgError && <p className="event-search-error">{imgError}</p>}
              {canEditDayImage && (
                <p className="catering__desc" style={{ marginTop: 8 }}>
                  Como organizador/admin podés ponerle una imagen a cada día con el botón 📷.
                </p>
              )}
            </>
          )}
        </div>

        <div className="catering__card">
          <span className="catering__tag">Detalle del día</span>
          <h3 className="catering__name" style={{ textTransform: 'capitalize' }}>{selectedLabel}</h3>
          {dayImages[selected] && (
            <img
              className="cal-detail-cover"
              src={dayImages[selected]}
              alt={`Imagen del día ${selectedLabel}`}
            />
          )}
          {canEditDayImage && (
            <div className="cal-detail-imgactions">
              <button
                type="button"
                className="event-edit-btn cal-detail-imgbtn"
                disabled={imgBusy}
                onClick={() => openImagePicker(selected)}
              >
                {dayImages[selected] ? 'Cambiar imagen del día' : 'Poner imagen al día'}
              </button>
              {dayImages[selected] && (
                <button
                  type="button"
                  className="event-delete-btn cal-detail-imgbtn"
                  onClick={() => removeDayImage(selected)}
                >
                  Quitar
                </button>
              )}
            </div>
          )}
          {selectedList.length === 0 ? (
            <p className="catering__desc">No hay eventos este día.</p>
          ) : (
            <>
              <div className="catering__actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                {selectedList.map((ev) => {
                  const d = parseLocal(ev.fecha_hora)
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      className="cal-event-row"
                      title={`Ver ${ev.nombre}`}
                      onClick={(e) => openPreview(ev, e.currentTarget)}
                    >
                      <span className="cal-event-row-main">
                        <strong>{ev.nombre}</strong>
                        <span className="catering__desc">
                          {d ? d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : ''}{ev.lugar ? ` · ${ev.lugar}` : ''}
                        </span>
                      </span>
                      {ev.estado && ev.estado !== 'publicado' && (
                        <span className={`event-state-badge event-state-badge--${ev.estado}`} style={{ position: 'static' }}>
                          {ev.estado}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
              <p className="catering__desc" style={{ marginTop: 8 }}>
                Hacé clic en un evento para ver su entrada completa.
              </p>
            </>
          )}
        </div>
      </section>

      {preview && (
        <EventPreviewPanel
          key={preview.ev.id}
          evento={preview.ev}
          imagen={preview.imagen}
          sourceEl={preview.sourceEl}
          onClose={() => setPreview(null)}
        />
      )}
    </main>
  )
}
