import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AdminNav from './AdminNav'
import Confetti from './Confetti'
import { renderEntranceQr } from '../hooks/useEntradaQr'
import {
  listEntradas,
  listEventos,
  createEntrada,
  usarEntrada,
  expirarEntrada,
  fetchEventoAccesos,
  verificarCodigoQr,
  escanearCodigoQr,
} from '../api/client'
import './styles/dashboard.css'
import './styles/premium.css'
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

function extractTokenInput(raw) {
  const val = (raw ?? '').trim()
  if (!val) return ''
  const match = val.match(/\/entrada\/([a-fA-F0-9-]{8,})/)
  if (match) return match[1]
  return val
}

function QrTicketModal({ item, eventName, onClose, onNavigate, onUsar, onExpirar, canValidate, canExpire }) {
  const [qr, setQr] = useState(null)
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    renderEntranceQr(item.token).then((res) => {
      if (!alive) return
      setQr(res.qrDataUrl)
      setUrl(res.url)
    })
    return () => {
      alive = false
    }
  }, [item.token])

  async function handleCopy() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  function handleDownload() {
    if (!qr) return
    const a = document.createElement('a')
    a.href = qr
    a.download = `qr-entrada-${item.token.slice(0, 8)}.png`
    a.click()
  }

  async function runAction(fn) {
    setBusy(true)
    setError('')
    try {
      await fn(item.token)
    } catch (err) {
      setError(err.message || 'No se pudo completar la acción')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`QR de entrada ${item.token}`}>
      <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 420 }}>
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <span className="catering__tag" style={{ display: 'inline-block', marginBottom: 8 }}>
          {item.status}
        </span>
        <h3 className="event-edit-modal__title">{eventName || 'Entrada de evento'}</h3>
        <p className="event-edit-modal__name" style={{ fontFamily: 'monospace', fontSize: 12 }}>
          {item.token}
        </p>

        <div style={{ display: 'grid', placeItems: 'center', margin: '14px 0' }}>
          <div className={`qr-box glow${item.status === 'valida' ? ' strong' : ''}`} style={{ width: 240, height: 240 }}>
            {qr ? (
              <>
                <img src={qr} alt={`QR ${item.token}`} />
                {item.status === 'valida' && (
                  <>
                    <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                    <span className="qr-scanline" aria-hidden="true" />
                  </>
                )}
              </>
            ) : (
              <span style={{ color: '#22302b' }}>Generando QR…</span>
            )}
          </div>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-soft)', wordBreak: 'break-all', margin: '8px 0 14px' }}>
          {url}
        </p>

        {error && <p className="event-edit-modal__error">{error}</p>}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 12 }}>
          <button type="button" className="btn-glass" style={{ padding: '7px 14px', fontSize: 12 }} onClick={handleCopy}>
            {copied ? '¡Copiado!' : 'Copiar enlace'}
          </button>
          <button type="button" className="btn-glass" style={{ padding: '7px 14px', fontSize: 12 }} onClick={handleDownload}>
            Descargar PNG
          </button>
          <button
            type="button"
            className="btn-glass"
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => {
              onClose()
              onNavigate(`/entrada/${item.token}`)
            }}
          >
            Abrir vista puerta
          </button>
        </div>

        {item.status === 'valida' && (canValidate || canExpire) && (
          <div className="event-edit-modal__actions" style={{ justifyContent: 'center', marginTop: 16 }}>
            {canValidate && (
              <button
                type="button"
                className="confirm-btn"
                disabled={busy}
                onClick={() => runAction(onUsar)}
              >
                {busy ? 'Procesando…' : 'Validar (Usar)'}
              </button>
            )}
            {canExpire && (
              <button
                type="button"
                className="confirm-btn confirm-btn--danger"
                disabled={busy}
                onClick={() => runAction(onExpirar)}
              >
                Expirar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function CameraScanner({ onDetected }) {
  const videoRef = useRef(null)
  const [camActive, setCamActive] = useState(false)
  const [camError, setCamError] = useState('')
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window

  useEffect(() => {
    if (!camActive) return
    let stream = null
    let rafId = 0
    let cancelled = false

    async function startCamera() {
      setCamError('')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
          const scanTick = async () => {
            if (cancelled) return
            try {
              if (videoRef.current && videoRef.current.readyState >= 2) {
                const codes = await detector.detect(videoRef.current)
                if (codes.length > 0 && codes[0].rawValue) {
                  onDetected(codes[0].rawValue)
                  setCamActive(false)
                  return
                }
              }
            } catch {
              // continuar escaneando
            }
            rafId = window.requestAnimationFrame(scanTick)
          }
          rafId = window.requestAnimationFrame(scanTick)
        }
      } catch {
        setCamError('No se pudo acceder a la cámara. Verificá los permisos del navegador.')
        setCamActive(false)
      }
    }

    startCamera()

    return () => {
      cancelled = true
      if (rafId) window.cancelAnimationFrame(rafId)
      if (stream) stream.getTracks().forEach((t) => t.stop())
    }
  }, [camActive, onDetected])

  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-glass"
          style={{ padding: '7px 14px', fontSize: 12 }}
          onClick={() => setCamActive((v) => !v)}
        >
          {camActive ? 'Detener cámara' : '📷 Escanear con cámara'}
        </button>
        {!supported && camActive && (
          <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>
            Tu navegador no soporta lectura automática; pegá el token o URL arriba.
          </span>
        )}
      </div>

      {camError && <p className="event-edit-modal__error">{camError}</p>}

      {camActive && (
        <div
          style={{
            marginTop: 12,
            position: 'relative',
            maxWidth: 320,
            borderRadius: 16,
            overflow: 'hidden',
            border: '1px solid var(--accent)',
            background: '#000',
          }}
        >
          <video ref={videoRef} muted playsInline style={{ width: '100%', display: 'block' }} />
          <span className="qr-scanline" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}

export default function EntradasView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const canListAll = user?.rol === 'admin' || user?.rol === 'organizer'
  const canValidate = user?.rol === 'admin' || user?.rol === 'organizer' || user?.rol === 'staff'
  const canExpire = user?.rol === 'admin' || user?.rol === 'organizer'
  const canEmit = user?.rol !== 'staff'

  const [eventos, setEventos] = useState([])
  const [items, setItems] = useState([])
  const [serverStats, setServerStats] = useState(null)
  const [accesos, setAccesos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filtros
  const [eventoFilter, setEventoFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  // Emisión de nueva entrada QR
  const [emitEventoId, setEmitEventoId] = useState('')
  const [emitting, setEmitting] = useState(false)
  const [emitError, setEmitError] = useState('')
  const [modalTicket, setModalTicket] = useState(null)
  const [celebrate, setCelebrate] = useState(false)

  // Validador / Escáner en puerta
  const [scanInput, setScanInput] = useState('')
  const [scanResult, setScanResult] = useState(null)
  const [scanBusy, setScanBusy] = useState(false)
  const [scanError, setScanError] = useState('')

  useEffect(() => {
    listEventos()
      .then((res) => {
        const list = res.eventos ?? []
        setEventos(list)
        const firstPub = list.find((ev) => ev.estado === 'publicado')
        if (firstPub) setEmitEventoId(firstPub.id)
      })
      .catch(() => setEventos([]))
  }, [])

  const load = useCallback(async () => {
    if (!canListAll) {
      setLoading(false)
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await listEntradas({
        eventoId: eventoFilter || undefined,
        status: statusFilter || undefined,
      })
      setItems(res.entradas ?? [])
      setServerStats(res.stats ?? null)

      if (eventoFilter) {
        try {
          const accRes = await fetchEventoAccesos(eventoFilter)
          setAccesos(accRes.accesos ?? [])
        } catch {
          setAccesos([])
        }
      } else {
        setAccesos([])
      }
    } catch (err) {
      setError(err.message || 'No se pudo cargar las entradas')
    } finally {
      setLoading(false)
    }
  }, [canListAll, eventoFilter, statusFilter])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  const eventosById = useMemo(() => {
    const map = new Map()
    for (const ev of eventos) map.set(ev.id, ev)
    return map
  }, [eventos])

  const publicados = useMemo(
    () => eventos.filter((ev) => ev.estado === 'publicado'),
    [eventos],
  )

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) => {
      const evName = eventosById.get(item.evento_id)?.nombre ?? item.eventName ?? ''
      return (
        item.token.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        evName.toLowerCase().includes(q)
      )
    })
  }, [items, searchQuery, eventosById])

  const stats = useMemo(() => {
    if (serverStats) {
      const pct =
        serverStats.emitidas > 0
          ? `${Math.round((serverStats.usadas / serverStats.emitidas) * 100)}%`
          : '0%'
      return [
        { label: 'Emitidas', value: String(serverStats.emitidas) },
        { label: 'Válidas', value: String(serverStats.validas) },
        { label: 'Usadas', value: String(serverStats.usadas) },
        { label: 'Asistencia', value: pct },
      ]
    }
    return [
      { label: 'Total', value: String(items.length) },
      { label: 'Válidas', value: String(items.filter((i) => i.status === 'valida').length) },
      { label: 'Usadas', value: String(items.filter((i) => i.status === 'usada').length) },
      { label: 'Expiradas', value: String(items.filter((i) => i.status === 'expirada').length) },
    ]
  }, [items, serverStats])

  async function handleEmitir(e) {
    e.preventDefault()
    if (!emitEventoId) {
      setEmitError('Seleccioná un evento publicado')
      return
    }
    setEmitting(true)
    setEmitError('')
    try {
      const { entrada } = await createEntrada(emitEventoId)
      setCelebrate(true)
      setModalTicket(entrada)
      if (canListAll) await load()
    } catch (err) {
      setEmitError(err.message || 'No se pudo emitir la entrada')
    } finally {
      setEmitting(false)
    }
  }

  async function handleUsarToken(tokenValue) {
    const updated = await usarEntrada(tokenValue)
    setCelebrate(true)
    setItems((prev) => prev.map((it) => (it.token === tokenValue ? { ...it, ...updated } : it)))
    setModalTicket((prev) => (prev && prev.token === tokenValue ? { ...prev, ...updated } : prev))
    setScanResult((prev) => (prev && prev.token === tokenValue ? { ...prev, ...updated } : prev))
    if (eventoFilter) {
      fetchEventoAccesos(eventoFilter)
        .then((r) => setAccesos(r.accesos ?? []))
        .catch(() => {})
    }
    return updated
  }

  async function handleExpirarToken(tokenValue) {
    const updated = await expirarEntrada(tokenValue)
    setItems((prev) => prev.map((it) => (it.token === tokenValue ? { ...it, ...updated } : it)))
    setModalTicket((prev) => (prev && prev.token === tokenValue ? { ...prev, ...updated } : prev))
    setScanResult((prev) => (prev && prev.token === tokenValue ? { ...prev, ...updated } : prev))
    if (eventoFilter) {
      fetchEventoAccesos(eventoFilter)
        .then((r) => setAccesos(r.accesos ?? []))
        .catch(() => {})
    }
    return updated
  }

  const consultarTokenEnPuerta = useCallback(async (rawValue, autoUsar = false) => {
    const raw = (rawValue ?? '').trim()
    if (!raw) {
      setScanError('Ingresá o escaneá un código QR, token o URL')
      return
    }
    setScanBusy(true)
    setScanError('')
    try {
      const res = autoUsar
        ? await escanearCodigoQr(raw)
        : await verificarCodigoQr(raw)

      if (res.type === 'entrada') {
        setScanResult({
          kind: 'entrada',
          ...res.entrada,
          status: res.status || res.entrada?.status,
          valid: res.valid,
        })
        if (autoUsar && res.valid) setCelebrate(true)
        if (autoUsar && canListAll) load()
      } else if (res.type === 'estacionamiento') {
        setScanResult({
          kind: 'estacionamiento',
          status: res.estacionamiento?.estado || 'disponible',
          eventName: `Playa: ${res.estacionamiento?.nombre}`,
          token: res.estacionamiento?.id,
          valid: res.valid,
          libres: res.libres,
        })
        if (autoUsar && res.valid) setCelebrate(true)
      } else if (res.type === 'catering') {
        setScanResult({
          kind: 'catering',
          status: res.valid ? 'activo' : 'inactivo',
          eventName: `${res.catering?.nombre} (${res.eventName || 'Catering'})`,
          token: res.catering?.id,
          valid: res.valid,
        })
        if (autoUsar && res.valid) setCelebrate(true)
      } else {
        const cleanToken = extractTokenInput(raw)
        setScanResult({
          kind: res.type || 'qr',
          status: res.status || 'pendiente',
          eventName: 'Sesión QR',
          token: res.id || cleanToken,
          valid: res.valid,
        })
      }
    } catch (err) {
      setScanResult(null)
      if (err.status === 404 || err.status === 400) {
        setScanError(err.message || 'Código QR inexistente o con formato inválido')
      } else {
        setScanError(err.message || 'Error al verificar el código QR')
      }
    } finally {
      setScanBusy(false)
    }
  }, [canListAll, load])

  return (
    <main className="dash-wrap">
      <Confetti active={celebrate} count={100} onDone={() => setCelebrate(false)} />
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
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button">
                {theme.isDark ? 'Modo claro' : 'Modo oscuro'}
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

      <section className="catering catering--page" aria-label="Entradas y Control QR">
        <div className="catering__head">
          <h2 className="catering__title">Entradas &amp; QR</h2>
          <p className="catering__sub">
            Emisión de entradas con código QR único, control de acceso en puerta e historial
          </p>
        </div>

        {canListAll && (
          <div className="catering__stats">
            {stats.map((stat) => (
              <div key={stat.label} className="catering__stat">
                <p className="catering__stat-value">{stat.value}</p>
                <p className="catering__stat-label">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Paneles superiores: Emitir entrada QR + Escáner / Validador en puerta */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.2rem',
            marginBottom: '2rem',
          }}
        >
          {canEmit && (
            <form onSubmit={handleEmitir} className="catering__card">
              <span className="catering__tag">Generador QR</span>
              <h3 className="catering__name">Emitir nueva entrada</h3>
              <p className="catering__desc">
                Seleccioná un evento publicado para generar al instante un ticket con código QR único.
              </p>
              <label className="event-form-label" style={{ marginTop: 8 }}>
                Evento publicado
                <select
                  className="event-form-input"
                  value={emitEventoId}
                  onChange={(e) => setEmitEventoId(e.target.value)}
                >
                  {publicados.length === 0 && <option value="">No hay eventos publicados</option>}
                  {publicados.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.nombre} ({ev.lugar || 'Sin lugar'})
                    </option>
                  ))}
                </select>
              </label>
              {emitError && <p className="event-edit-modal__error">{emitError}</p>}
              <div className="catering__actions">
                <button
                  type="submit"
                  className="confirm-btn"
                  disabled={emitting || publicados.length === 0}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '0.55rem 1.2rem',
                    background: 'var(--accent)',
                    color: 'var(--bg)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {emitting ? 'Generando QR…' : 'Generar entrada QR'}
                </button>
              </div>
            </form>
          )}

          {canValidate && (
            <div className="catering__card">
              <span className="catering__tag">Control de acceso</span>
              <h3 className="catering__name">Validar QR en puerta</h3>
              <p className="catering__desc">
                Pegá el token o URL del QR o usá la cámara para verificar y acreditar el ingreso.
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <input
                  className="event-form-input"
                  style={{ flex: 1, minWidth: 180, marginTop: 0 }}
                  placeholder="Pegar token UUID o URL /entrada/..."
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      consultarTokenEnPuerta(scanInput, false)
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn-glass"
                  disabled={scanBusy}
                  onClick={() => consultarTokenEnPuerta(scanInput, false)}
                >
                  Verificar
                </button>
                <button
                  type="button"
                  className="btn-glass"
                  disabled={scanBusy}
                  onClick={() => consultarTokenEnPuerta(scanInput, true)}
                >
                  Validar directo
                </button>
              </div>

              <CameraScanner
                onDetected={(raw) => {
                  setScanInput(raw)
                  consultarTokenEnPuerta(raw, false)
                }}
              />

              {scanError && <p className="event-edit-modal__error">{scanError}</p>}

              {scanResult && (
                <div
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--panel-bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span className="catering__tag">{scanResult.status}</span>
                    <div style={{ fontWeight: 600, marginTop: 4 }}>{scanResult.eventName || 'Evento'}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-soft)', fontFamily: 'monospace' }}>
                      {scanResult.token?.slice(0, 16)}…
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(scanResult.status === 'valida' || scanResult.valid) && (
                      <button
                        type="button"
                        className="btn-glass"
                        disabled={scanBusy}
                        onClick={() =>
                          consultarTokenEnPuerta(
                            scanResult.kind === 'estacionamiento'
                              ? `estacionamiento:${scanResult.token}`
                              : scanResult.kind === 'catering'
                                ? `catering:${scanResult.token}`
                                : scanResult.token,
                            true,
                          )
                        }
                      >
                        ✓ Acreditar acceso
                      </button>
                    )}
                    {(!scanResult.kind || scanResult.kind === 'entrada') && (
                      <button
                        type="button"
                        className="btn-glass"
                        onClick={() => setModalTicket(scanResult)}
                      >
                        Ver QR
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Filtros de listado (admin / organizer) */}
        {canListAll && (
          <>
            <div
              style={{
                display: 'flex',
                gap: '0.8rem',
                flexWrap: 'wrap',
                marginBottom: '1.5rem',
                alignItems: 'center',
              }}
            >
              <div className="event-search" role="search" style={{ flex: '1 1 240px' }}>
                <div className="InputContainer">
                  <input
                    className="input"
                    placeholder="Buscar por token, evento o estado…"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Buscar entrada"
                  />
                </div>
              </div>

              <select
                className="event-form-input"
                style={{ width: 'auto', minWidth: 200, marginTop: 0, borderRadius: 999 }}
                value={eventoFilter}
                onChange={(e) => setEventoFilter(e.target.value)}
                aria-label="Filtrar por evento"
              >
                <option value="">Todos los eventos</option>
                {eventos.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.nombre}
                  </option>
                ))}
              </select>

              <select
                className="event-form-input"
                style={{ width: 'auto', minWidth: 160, marginTop: 0, borderRadius: 999 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                <option value="valida">Válidas</option>
                <option value="usada">Usadas</option>
                <option value="expirada">Expiradas</option>
              </select>
            </div>

            {loading && <p className="catering__note">Cargando entradas…</p>}
            {!loading && error && <p className="event-edit-modal__error">{error}</p>}

            {!loading && !error && filteredItems.length === 0 && (
              <p className="catering__note">No hay entradas para los filtros seleccionados.</p>
            )}

            {!loading && !error && filteredItems.length > 0 && (
              <div className="catering__grid">
                {filteredItems.map((item) => {
                  const evName = eventosById.get(item.evento_id)?.nombre ?? item.eventName ?? 'Evento'
                  return (
                    <article key={item.id} className="catering__card">
                      <span className="catering__tag">{item.status}</span>
                      <h3 className="catering__name">{evName}</h3>
                      <p className="catering__desc" style={{ fontFamily: 'monospace', fontSize: 12.5 }}>
                        Token: {item.token.slice(0, 14)}…
                      </p>
                      <p className="catering__desc">
                        Expira:{' '}
                        {item.expires_at ? new Date(item.expires_at).toLocaleString('es-AR') : '—'}
                      </p>
                      {item.used_at && (
                        <p className="catering__desc">
                          Usada: {new Date(item.used_at).toLocaleString('es-AR')}
                        </p>
                      )}
                      <div className="catering__actions">
                        <button
                          type="button"
                          className="event-edit-btn"
                          onClick={() => setModalTicket({ ...item, eventName: evName })}
                        >
                          Mostrar QR
                        </button>
                        <button
                          type="button"
                          className="event-edit-btn"
                          onClick={() => onNavigate(`/entrada/${item.token}`)}
                        >
                          Abrir puerta
                        </button>
                        {item.status === 'valida' && canValidate && (
                          <button
                            type="button"
                            className="event-edit-btn"
                            onClick={() => handleUsarToken(item.token)}
                          >
                            Usar
                          </button>
                        )}
                        {item.status === 'valida' && canExpire && (
                          <button
                            type="button"
                            className="event-delete-btn"
                            onClick={() => handleExpirarToken(item.token)}
                          >
                            Expirar
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}

            {eventoFilter && accesos.length > 0 && (
              <div style={{ marginTop: '3rem' }}>
                <h3 className="catering__name" style={{ fontSize: '1.25rem', marginBottom: '0.8rem' }}>
                  Historial de validaciones del evento ({accesos.length})
                </h3>
                <div className="catering__grid">
                  {accesos.slice(0, 12).map((acc) => (
                    <article key={acc.id} className="catering__card">
                      <span className="catering__tag">{acc.resultado}</span>
                      <p className="catering__desc">{acc.detalle || 'Validación en puerta'}</p>
                      <p className="catering__desc" style={{ fontSize: 12 }}>
                        Operador: {acc.operador_email || 'Sistema'} ·{' '}
                        {acc.created_at ? new Date(acc.created_at).toLocaleString('es-AR') : '—'}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {modalTicket && (
        <QrTicketModal
          item={modalTicket}
          eventName={eventosById.get(modalTicket.evento_id)?.nombre ?? modalTicket.eventName}
          onClose={() => setModalTicket(null)}
          onNavigate={onNavigate}
          onUsar={handleUsarToken}
          onExpirar={handleExpirarToken}
          canValidate={canValidate}
          canExpire={canExpire}
        />
      )}
    </main>
  )
}
