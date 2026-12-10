// =============================================================================
// ARCHIVO: frontend/src/components/BilleteraView.jsx
// FUNCION: Vista "Mis Tickets" / Billetera (/billetera y /entradas).
// Muestra las tarjetas de entradas, catering y estacionamientos del usuario,
// sus codigos QR listos para presentar, cancelaciones y lector/escaner QR con camara.
// =============================================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import AdminNav from './AdminNav'
import { fetchBilletera, verificarCodigoQr, escanearCodigoQr, cancelarEntrada, cancelarPago } from '../api/client'
import { openMapModal } from '../utils/mapModalStore'
import { isVideoUrl } from '../utils/media'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'
import './styles/wallet.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Mis Tickets', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const CARD_DEFS = [
  { key: 'entradas', brand: 'Entradas', theme: 'orange' },
  { key: 'catering', brand: 'Catering', theme: 'light' },
  { key: 'estacionamiento', brand: 'Estacionamiento', theme: 'olive' },
]

const TICKET_ART = {
  entradas: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=500&q=80',
  catering: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=500&q=80',
  estacionamiento: 'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=500&q=80',
}

function TicketCard({ item, onOpen }) {
  const historial = item.status === 'usada' || item.status === 'expirada' || item.status === 'cancelada'
  const badge = item.status === 'usada' ? 'USADO' : item.status === 'expirada' ? 'VENCIDO' : item.status === 'cancelada' ? 'CANCELADO' : ''
  const fecha = item.fecha ? new Date(item.fecha) : null
  const valida = fecha && !Number.isNaN(fecha.getTime())
  const dd = valida ? String(fecha.getDate()).padStart(2, '0') : '--'
  const mm = valida ? String(fecha.getMonth() + 1).padStart(2, '0') : '--'
  const yyyy = valida ? fecha.getFullYear() : ''
  const desc = item.lugar ? `${item.nombre} · ${item.lugar}` : item.nombre
  return (
    <article
      className={`tk-card tk-${historial ? 'muted' : item.theme}`}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(item))}
      aria-label={`${item.brand}: ${item.nombre}`}
    >
      <div className="tk-artwork">
        {item.imagen && isVideoUrl(item.imagen) ? (
          <video
            src={item.imagen}
            autoPlay
            loop
            muted
            playsInline
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <img src={item.imagen || TICKET_ART[item.category]} alt={item.brand} />
        )}
        {badge && <span className="tk-badge">{badge}</span>}
      </div>
      <div className="tk-body">
        <div className="tk-date">
          <span>{dd}</span>
          <span className="tk-date-line" />
          <div className="tk-month-year">
            <span>{mm}</span>
            <span className="tk-year">{yyyy}</span>
          </div>
        </div>
        <div className="tk-brand">TIMEQR</div>
      </div>
      <div className="tk-tear">
        <span className="tk-notch tk-notch-l" />
        <div className="tk-dash" />
        <span className="tk-notch tk-notch-r" />
      </div>
      <div className="tk-footer">
        <div className="tk-footer-top">
          <span className="tk-type">{badge || item.brand.toUpperCase()}</span>
          <div className="tk-mini-barcode" />
        </div>
        <div className="tk-footer-bottom">
          <p className="tk-desc">{desc}</p>
          <div className="tk-qr">{item.qrDataUrl && <img src={item.qrDataUrl} alt="" />}</div>
        </div>
      </div>
    </article>
  )
}

// Mismos roles que ya pueden validar QR en el resto de la app
// (CateringView, EstacionamientosView, EntranceView).
const CAN_SCAN_ROLES = ['admin', 'organizer']

const formatMonto = (monto) =>
  `$ ${Number(monto ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatFecha = (fecha) => {
  if (!fecha) return ''
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="40" height="40">
      <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z" />
    </svg>
  )
}

function TarjetaDetalleModal({ brand, category, items, onClose, onCancelled }) {
  const [enlarged, setEnlarged] = useState(null)
  const [confirmingId, setConfirmingId] = useState(null)
  const [cancelingId, setCancelingId] = useState(null)
  const [cancelError, setCancelError] = useState('')

  async function handleCancelar(item) {
    const key = item.pagoId || item.token
    setCancelingId(key)
    setCancelError('')
    try {
      if (item.pagoId) {
        await cancelarPago(item.pagoId)
      } else if (item.token) {
        await cancelarEntrada(item.token)
      } else {
        throw new Error('No se encontró el pago para cancelar')
      }
      setConfirmingId(null)
      onCancelled?.()
    } catch (err) {
      setCancelError(err.message || 'No se pudo cancelar el pago')
    } finally {
      setCancelingId(null)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`QR guardados en ${brand}`}>
      <div className="event-edit-modal__card" style={{ textAlign: 'center', maxWidth: 440, maxHeight: '80vh', overflowY: 'auto' }}>
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <h3 className="event-edit-modal__title">{brand}</h3>
        <p className="event-edit-modal__name">
          {items.length === 0
            ? 'Todavía no guardaste ningún QR en esta tarjeta.'
            : `${items.length} QR guardado${items.length === 1 ? '' : 's'}`}
        </p>

        {items.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
            {items.map((item) => (
              <div
                key={item.pagoId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  textAlign: 'left',
                  border: '1px solid var(--border, #2a2a2a)',
                  borderRadius: 14,
                  padding: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => item.qrDataUrl && setEnlarged(item.qrDataUrl)}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', flexShrink: 0 }}
                  aria-label={`Agrandar QR de ${item.nombre}`}
                >
                  <div className="qr-box glow" style={{ width: 72, height: 72 }}>
                    {item.qrDataUrl && <img src={item.qrDataUrl} alt={`QR de ${item.nombre}`} />}
                  </div>
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{item.nombre}</p>
                  {item.categoria && (
                    <p style={{ margin: '2px 0', fontSize: 12, color: 'var(--text-soft)' }}>{item.categoria}</p>
                  )}
                  {item.lugar && (
                    <p style={{ margin: '2px 0', fontSize: 12, color: 'var(--text-soft)' }}>
                      <button
                        type="button"
                        onClick={() => openMapModal(item.lugar)}
                        style={{ color: 'inherit', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer' }}
                        title="Ver mapa"
                      >
                        {item.lugar}
                      </button>
                    </p>
                  )}
                  {item.status && (
                    <p style={{ margin: '2px 0', fontSize: 12, color: 'var(--text-soft)' }}>Estado: {item.status}</p>
                  )}
                  <p style={{ margin: '2px 0', fontSize: 13, fontWeight: 600, color: 'var(--ok, #3be60b)' }}>
                    {formatMonto(item.monto)}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: 'var(--text-soft)' }}>{formatFecha(item.fecha)}</p>

                  {((category === 'entradas' && item.status === 'valida') || category === 'catering' || category === 'estacionamiento') && (
                    confirmingId === (item.pagoId || item.token) ? (
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <button
                          type="button"
                          className="confirm-btn"
                          disabled={cancelingId === (item.pagoId || item.token)}
                          onClick={() => handleCancelar(item)}
                          style={{ fontSize: 11, padding: '6px 10px' }}
                        >
                          {cancelingId === (item.pagoId || item.token) ? 'Cancelando…' : 'Confirmar cancelación'}
                        </button>
                        <button
                          type="button"
                          className="cancel-btn"
                          disabled={cancelingId === (item.pagoId || item.token)}
                          onClick={() => setConfirmingId(null)}
                          style={{ fontSize: 11, padding: '6px 10px' }}
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="cancel-btn"
                        onClick={() => setConfirmingId(item.pagoId || item.token)}
                        style={{ fontSize: 11, padding: '6px 10px', marginTop: 8 }}
                      >
                        Cancelar y pedir reembolso
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {cancelError && <p className="event-edit-modal__error">{cancelError}</p>}

        {enlarged && (
          <div
            onClick={() => setEnlarged(null)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          >
            <img src={enlarged} alt="QR ampliado" style={{ width: 'min(80vw, 420px)', height: 'min(80vw, 420px)', background: '#fff', borderRadius: 16, padding: 12 }} />
          </div>
        )}

        <div className="event-edit-modal__actions" style={{ justifyContent: 'center', marginTop: 18 }}>
          <button type="button" className="cancel-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}

function ResultadoScan({ result, onConfirmar, confirming, confirmMsg, onReset }) {
  const valido = Boolean(result?.valid)
  const tipoLabel = {
    entrada: 'Entrada',
    catering: 'Catering',
    'catering-consumo': 'Catering (compra)',
    estacionamiento: 'Estacionamiento',
    'estacionamiento-lugar': 'Lugar de estacionamiento',
    'estacionamiento-consumo': 'Estacionamiento (compra)',
    'qr-login': 'Inicio de sesión (no es un QR de pago)',
  }[result.type] || result.type

  const motivoNoValido = (() => {
    if (valido) return ''
    if (result.type === 'entrada') return `Estado: ${result.status || 'no válido'}`
    if (result.type === 'estacionamiento' || result.type === 'estacionamiento-consumo') {
      if (result.usado) return 'Este QR ya fue validado antes'
      if (result.estacionamiento?.estado === 'cerrado') return 'El estacionamiento está cerrado'
      if (result.type === 'estacionamiento' && (result.libres ?? 0) <= 0) return 'No hay lugares disponibles'
      return 'El estacionamiento no está disponible para validar'
    }
    if (result.type === 'estacionamiento-lugar') {
      if (result.usado) return 'Este lugar ya fue validado antes'
      return 'El lugar no está disponible para validar'
    }
    if (result.type === 'catering' || result.type === 'catering-consumo') {
      if (result.usado) return 'Este QR ya fue validado antes'
      return 'El catering no está disponible para validar'
    }
    return ''
  })()

  return (
    <div
      className="event-edit-modal__card"
      style={{ width: '100%', maxWidth: 360, textAlign: 'center', padding: 20, border: `1px solid ${valido ? 'var(--ok, #3be60b)' : 'var(--danger, #e74c3c)'}` }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 48,
          height: 48,
          borderRadius: '50%',
          background: valido ? 'var(--ok, #3be60b)' : 'var(--danger, #e74c3c)',
          color: '#fff',
          fontSize: 22,
          fontWeight: 700,
          marginBottom: 10,
        }}
      >
        {valido ? '✓' : '!'}
      </span>
      <h3 style={{ margin: '0 0 4px' }}>{valido ? 'QR válido' : 'QR no disponible'}</h3>
      <p style={{ fontSize: 12, color: 'var(--text-soft)', marginBottom: 10 }}>{tipoLabel}</p>

      {motivoNoValido && (
        <p style={{ fontSize: 13, color: 'var(--danger, #e74c3c)', marginBottom: 10, fontWeight: 600 }}>
          {motivoNoValido}
        </p>
      )}

      {result.type === 'entrada' && (
        <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 10 }}>
          <p style={{ margin: '2px 0' }}>{result.entrada?.eventName}</p>
          <p style={{ margin: '2px 0', color: 'var(--text-soft)' }}>Estado: {result.status}</p>
        </div>
      )}
      {(result.type === 'catering' || result.type === 'catering-consumo') && (
        <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 10 }}>
          <p style={{ margin: '2px 0' }}>{result.catering?.nombre} · {result.catering?.categoria}</p>
          <p style={{ margin: '2px 0', color: 'var(--text-soft)' }}>{result.eventName}</p>
        </div>
      )}
      {(result.type === 'estacionamiento' || result.type === 'estacionamiento-consumo') && (
        <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 10 }}>
          <p style={{ margin: '2px 0' }}>{result.estacionamiento?.nombre}</p>
          <p style={{ margin: '2px 0', color: 'var(--text-soft)' }}>
            Estado: {result.estacionamiento?.estado} · Libres: {result.libres}
          </p>
        </div>
      )}
      {result.type === 'estacionamiento-lugar' && (
        <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: 10 }}>
          <p style={{ margin: '2px 0' }}>
            {/^lugar\b/i.test(String(result.lugar || '')) ? result.lugar : `Lugar ${result.lugar}`}
            {result.estacionamiento?.nombre ? ` · ${result.estacionamiento.nombre}` : ''}
          </p>
          {result.usado && <p style={{ margin: '2px 0', color: 'var(--danger, #e74c3c)' }}>Ya fue validado antes</p>}
        </div>
      )}

      {confirmMsg && <p style={{ color: 'var(--ok, #3be60b)', fontSize: 13, fontWeight: 600 }}>{confirmMsg}</p>}

      {valido && result.type === 'entrada' && !confirmMsg && (
        <button type="button" className="confirm-btn" disabled={confirming} onClick={() => onConfirmar()}>
          {confirming ? 'Confirmando…' : 'Marcar como usada'}
        </button>
      )}
      {valido && (result.type === 'catering' || result.type === 'catering-consumo') && !confirmMsg && (
        <button type="button" className="confirm-btn" disabled={confirming} onClick={() => onConfirmar()}>
          {confirming ? 'Validando…' : 'Validar consumo'}
        </button>
      )}
      {valido && result.type === 'estacionamiento' && !confirmMsg && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button type="button" className="confirm-btn" disabled={confirming} onClick={() => onConfirmar('ingreso')}>
            {confirming ? '…' : 'Registrar ingreso'}
          </button>
          <button type="button" className="cancel-btn" disabled={confirming} onClick={() => onConfirmar('egreso')}>
            {confirming ? '…' : 'Registrar egreso'}
          </button>
        </div>
      )}
      {valido && (result.type === 'estacionamiento-lugar' || result.type === 'estacionamiento-consumo') && !confirmMsg && (
        <button type="button" className="confirm-btn" disabled={confirming} onClick={() => onConfirmar()}>
          {confirming ? '…' : 'Validar y registrar'}
        </button>
      )}

      <div style={{ marginTop: 14 }}>
        <button type="button" className="cancel-btn" onClick={onReset}>
          Escanear otro QR
        </button>
      </div>
    </div>
  )
}

function OrganizerScanner() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const intervalRef = useRef(null)
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState(null)
  const [lastCode, setLastCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState('')
  const [error, setError] = useState('')
  const [facingMode, setFacingMode] = useState('environment')
  // BarcodeDetector no existe en Safari/iOS ni en la mayoria de navegadores
  // moviles (solo algunas versiones de Chrome Android con Google Play
  // Services). jsQR decodifica por canvas y funciona en cualquier celular,
  // asi que se usa siempre como mecanismo de deteccion.
  const supportsBarcodeDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window

  const stopTracks = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  const stopCamera = useCallback(() => {
    stopTracks()
    setScanning(false)
  }, [stopTracks])

  useEffect(() => () => stopTracks(), [stopTracks])

  const handleCode = useCallback(async (raw) => {
    const code = String(raw ?? '').trim()
    if (!code || busy) return
    stopCamera()
    setBusy(true)
    setError('')
    setConfirmMsg('')
    try {
      const data = await verificarCodigoQr(code)
      setResult(data)
      setLastCode(code)
    } catch (err) {
      setError(err.message || 'No se pudo verificar el código QR')
    } finally {
      setBusy(false)
    }
  }, [busy, stopCamera])

  async function startScan(preferredFacingMode = facingMode) {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Este navegador no permite acceder a la cámara. Usá HTTPS y un navegador compatible, o pegá el código manualmente.')
      return
    }
    setError('')
    setResult(null)
    setConfirmMsg('')
    stopTracks()

    const attempts = [
      { video: { facingMode: { ideal: preferredFacingMode } }, audio: false },
      preferredFacingMode === 'environment'
        ? { video: { facingMode: { ideal: 'user' } }, audio: false }
        : { video: { facingMode: { ideal: 'environment' } }, audio: false },
      { video: true, audio: false },
    ]

    let stream = null
    let lastErr = null
    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints)
        if (stream) break
      } catch (err) {
        lastErr = err
      }
    }

    if (!stream) {
      const denied = lastErr?.name === 'NotAllowedError' || lastErr?.name === 'SecurityError'
      setError(
        denied
          ? 'No se pudo acceder a la cámara (permiso denegado). Permití el acceso a la cámara en el navegador y reintentá, o pegá el código manualmente.'
          : 'No se pudo acceder a la cámara. Probá cambiar de cámara, usar HTTPS, o pegar el código manualmente.',
      )
      setScanning(false)
      return
    }

    try {
      streamRef.current = stream
      const track = stream.getVideoTracks()[0]
      const settingsFacing = track?.getSettings?.().facingMode
      if (settingsFacing === 'user' || settingsFacing === 'environment') {
        setFacingMode(settingsFacing)
      } else {
        setFacingMode(preferredFacingMode)
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setScanning(true)

      const detector = supportsBarcodeDetector
        ? new window.BarcodeDetector({ formats: ['qr_code'] })
        : null

      intervalRef.current = window.setInterval(async () => {
        const video = videoRef.current
        if (!video || video.readyState < 2) return

        if (detector) {
          try {
            const codes = await detector.detect(video)
            if (codes.length > 0 && codes[0].rawValue) {
              handleCode(codes[0].rawValue)
              return
            }
          } catch {
            // frame no decodificable todavía, se reintenta en el próximo tick
          }
          return
        }

        // Fallback universal (Safari/iOS y navegadores sin BarcodeDetector):
        // dibujamos el frame actual en un canvas oculto y lo decodificamos
        // con jsQR, que es JS puro y no depende de APIs del navegador.
        const canvas = canvasRef.current
        if (!canvas) return
        const width = video.videoWidth
        const height = video.videoHeight
        if (!width || !height) return
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(video, 0, 0, width, height)
        const imageData = ctx.getImageData(0, 0, width, height)
        const code = jsQR(imageData.data, width, height)
        if (code?.data) {
          handleCode(code.data)
        }
      }, 300)
    } catch {
      stopTracks()
      setScanning(false)
      setError('No se pudo iniciar la vista previa de la cámara. Podés pegar el código manualmente.')
    }
  }



  async function handleConfirmar(accion) {
    if (!lastCode) return
    setConfirming(true)
    try {
      const data = await escanearCodigoQr(lastCode, accion)
      if (data.type === 'estacionamiento') {
        setResult((prev) => ({ ...prev, estacionamiento: data.estacionamiento, libres: data.libres }))
        setConfirmMsg(`Registrado: ${data.accion} · Libres: ${data.libres}`)
      } else if (data.type === 'estacionamiento-consumo') {
        setResult((prev) => ({ ...prev, valid: false, usado: true }))
        setConfirmMsg('Estacionamiento validado. El QR ya no aparecerá en Mis Tickets del usuario.')
      } else if (data.type === 'entrada') {
        setResult((prev) => ({ ...prev, valid: data.valid, status: data.status, entrada: data.entrada }))
        const msg = {
          usada: 'Entrada marcada como usada',
          expirada: 'La entrada estaba expirada, no se marcó como usada',
          cancelada: 'La entrada está cancelada, no se marcó como usada',
        }[data.status] || 'No se pudo marcar la entrada como usada'
        setConfirmMsg(msg)
      } else if (data.type === 'catering') {
        setConfirmMsg('Consumo de catering validado')
      } else if (data.type === 'catering-consumo') {
        setResult((prev) => ({ ...prev, valid: false, usado: true }))
        setConfirmMsg('Catering validado. El QR ya no aparecerá en Mis Tickets del usuario.')
      } else if (data.type === 'estacionamiento-lugar') {
        setResult((prev) => ({ ...prev, valid: false, usado: true }))
        setConfirmMsg(`Ingreso registrado · Lugar ${data.lugar}. El QR ya no aparecerá en Mis Tickets.`)
      }
    } catch (err) {
      setError(err.message || 'No se pudo confirmar la validación')
    } finally {
      setConfirming(false)
    }
  }

  function handleReset() {
    setResult(null)
    setLastCode('')
    setConfirmMsg('')
    setError('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, width: '100%', maxWidth: 420, margin: '0 auto' }}>
      {!result && !scanning && (
        <button
          type="button"
          className="confirm-btn"
          onClick={() => startScan(facingMode)}
          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '22px 32px', fontSize: 16 }}
        >
          <QrIcon /> Escanear QR de pago
        </button>
      )}

      {scanning && (
        <>
          <div className="qr-box glow strong" style={{ width: 'min(280px, 100%)', aspectRatio: '1 / 1', position: 'relative', overflow: 'hidden' }}>
            <video ref={videoRef} muted playsInline autoPlay style={{ width: '100%', height: '100%', objectFit: 'cover', transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
            <span className="qr-scanline" aria-hidden="true" />
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-soft)', textAlign: 'center' }}>
            Apuntá la cámara al QR ({facingMode === 'user' ? 'frontal' : 'trasera'}).
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', width: '100%', maxWidth: 320 }}>
            <button
              type="button"
              className={facingMode === 'user' ? 'confirm-btn' : 'cancel-btn'}
              onClick={() => startScan('user')}
              disabled={facingMode === 'user'}
              style={{ flex: '1 1 140px', minWidth: 0, padding: '10px 12px', fontSize: 14, lineHeight: 1.2, textAlign: 'center', whiteSpace: 'normal', borderRadius: 12 }}
            >
              Cámara frontal
            </button>
            <button
              type="button"
              className={facingMode === 'environment' ? 'confirm-btn' : 'cancel-btn'}
              onClick={() => startScan('environment')}
              disabled={facingMode === 'environment'}
              style={{ flex: '1 1 140px', minWidth: 0, padding: '10px 12px', fontSize: 14, lineHeight: 1.2, textAlign: 'center', whiteSpace: 'normal', borderRadius: 12 }}
            >
              Cámara trasera
            </button>
          </div>
          <button type="button" className="cancel-btn" onClick={stopCamera} style={{ width: '100%', maxWidth: 320, padding: '10px 12px', fontSize: 14 }}>
            Cancelar escaneo
          </button>
        </>
      )}

      {error && <p className="event-edit-modal__error">{error}</p>}

      {result && (
        <ResultadoScan
          result={result}
          confirming={confirming}
          confirmMsg={confirmMsg}
          onConfirmar={handleConfirmar}
          onReset={handleReset}
        />
      )}
    </div>
  )
}

export default function BilleteraView({ user, onLogout, theme, onNavigate }) {
  const pathname = window.location.pathname
  const puedeEscanear = CAN_SCAN_ROLES.includes(user?.rol)

  const [detail, setDetail] = useState(null)
  const [wallet, setWallet] = useState(null)
  const [loading, setLoading] = useState(!puedeEscanear)
  const [error, setError] = useState('')

  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Mis Tickets' ? 'Escaner' : item.label,
    active: item.href === '/billetera'
      ? pathname === '/billetera' || pathname === '/entradas'
      : pathname === item.href,
  }))

  const load = useCallback(async () => {
    setError('')
    try {
      const data = await fetchBilletera()
      setWallet(data)
    } catch (err) {
      setError(err.message || 'No se pudo cargar Mis Tickets')
    } finally {
      setLoading(false)
    }
  }, [])

  // Carga inicial: la respuesta llega en los callbacks, no en el cuerpo del efecto.
  useEffect(() => {
    if (puedeEscanear) return
    let alive = true
    fetchBilletera()
      .then((data) => {
        if (alive) setWallet(data)
      })
      .catch((err) => {
        if (alive) setError(err.message || 'No se pudo cargar Mis Tickets')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [puedeEscanear])

  // Defensa ante overlays/modales previos que puedan dejar la pagina sin interaccion por teclado.
  useEffect(() => {
    document.body.style.overflow = ''
    document.body.style.pointerEvents = ''
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    const root = document.getElementById('root')
    if (root) root.removeAttribute('inert')
    document.body.removeAttribute('inert')
  }, [])

  const tarjetas = wallet?.tarjetas ?? { entradas: [], catering: [], estacionamiento: [] }
  const todos = CARD_DEFS.flatMap((def) =>
    (tarjetas[def.key] ?? []).map((item) => ({ ...item, category: def.key, brand: def.brand, theme: def.theme })),
  )
  const esHistorial = (item) => item.status === 'usada' || item.status === 'expirada' || item.status === 'cancelada'
  const activos = todos.filter((item) => !esHistorial(item))
  const historial = todos.filter(esHistorial)

  function openItem(item) {
    setDetail(item)
  }
  function closeDetail() {
    setDetail(null)
  }

  return (
    <main className="dash-wrap wallet-page">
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
            <button className="btn-glass" onClick={onLogout} type="button">
              Cerrar sesión
            </button>
          </>
        }
      />

      {puedeEscanear ? (
        <section className="wallet-app" aria-labelledby="wallet-title">
          <header className="wallet-app__header">
            <span>TIMEQR · CONTROL DE ACCESO</span>
            <h1 id="wallet-title">Escanear QR</h1>
            <p>Verificá si el QR de pago de un participante (entrada, catering o estacionamiento) es válido.</p>
          </header>

          <div style={{ marginTop: 40, width: '100%' }}>
            <OrganizerScanner />
          </div>
        </section>
      ) : (
        <section className="wallet-app" aria-labelledby="wallet-title">
          <header className="wallet-app__header">
            <span>TIMEQR · MIS TICKETS</span>
            <h1 id="wallet-title">Mis Tickets</h1>
            <p>Tus entradas, catering y estacionamiento, siempre a mano.</p>
          </header>

          {loading && <p style={{ color: 'var(--text-soft)' }}>Cargando Mis Tickets…</p>}
          {!loading && error && <p className="event-edit-modal__error">{error}</p>}

          {!loading && !error && wallet && (
            <p className="wallet-total" aria-live="polite">
              <span>Total de tickets activos</span>
              <strong>{formatMonto(wallet.saldoTotal)}</strong>
            </p>
          )}

          {!loading && !error && (
            <div className="tk-board">
              <section className="tk-section">
                <h2 className="tk-section-title">TICKETS ACTIVOS</h2>
                <div className="tk-row">
                  {activos.length === 0 && <p className="tk-empty">No tenés tickets activos.</p>}
                  {activos.map((item) => (
                    <TicketCard key={item.pagoId || item.token} item={item} onOpen={openItem} />
                  ))}
                </div>
              </section>
              <div className="tk-divider" />
              <section className="tk-section">
                <h2 className="tk-section-title">HISTORIAL DE TICKETS</h2>
                <div className="tk-row">
                  {historial.length === 0 && <p className="tk-empty">Todavía no tenés tickets en el historial.</p>}
                  {historial.map((item) => (
                    <TicketCard key={item.pagoId || item.token} item={item} onOpen={openItem} />
                  ))}
                </div>
              </section>
            </div>
          )}
          {!loading && !error && <p className="tk-helper">Hacé clic en un ticket para ver detalles o cancelarlo</p>}
        </section>
      )}

      {detail && (
        <TarjetaDetalleModal
          brand={detail.brand}
          category={detail.category}
          items={[detail]}
          onClose={closeDetail}
          onCancelled={load}
        />
      )}
    </main>
  )
}
