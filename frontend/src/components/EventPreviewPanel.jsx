import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { renderEntranceQr } from '../hooks/useEntradaQr'
import { createEntrada, crearPago, obtenerPago, uploadEventoTicketImagen } from '../api/client'
import { eventoMapsQuery } from '../utils/maps'
import { openMapModal } from '../utils/mapModalStore'
import './styles/dashboard.css'
import './styles/repeating.css'

// Mismos valores que SHANE_CONFIG del dashboard para que el efecto
// (movers + reveal del panel) se vea identico.
const PANEL_CONFIG = {
  clipPathDirection: 'top-bottom',
  steps: 6,
  stepDuration: 0.35,
  stepInterval: 0.05,
  moverPauseBeforeExit: 0.14,
  rotationRange: 0,
  wobbleStrength: 0,
  panelRevealEase: 'sine.inOut',
  panelRevealDurationFactor: 2,
  moverEnterEase: 'sine.in',
  moverExitEase: 'sine',
  pathMotion: 'linear',
  sineAmplitude: 50,
  sineFrequency: Math.PI,
}

const lerp = (a, b, t) => a + (b - a) * t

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

function formatFecha(fechaHora) {
  const d = fechaHora ? new Date(fechaHora) : null
  if (!d || Number.isNaN(d.getTime())) return '—'
  return d
    .toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/\./g, '')
    .toUpperCase()
}

function formatPrecio(precio) {
  const n = Number(precio ?? 0)
  if (!n) return 'Gratuita'
  return `$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

function formatNumeroEntrada(id) {
  if (id == null || id === '') return '—'
  // Los ids pueden ser UUIDs largos: nos quedamos con las 4 ultimas cifras.
  return String(id).slice(-4).toUpperCase()
}

/**
 * Panel de previsualizacion de un evento con el mismo efecto que los
 * eventos del dashboard (ShaneWeber): "movers" que vuelan desde el
 * elemento clickeado hasta la imagen del panel, y reveal con clip-path.
 *
 * Al montarlo corre la animacion de apertura. Se cierra con Escape o con
 * el boton Close, y avisa via onClose para que el padre lo desmonte.
 */
export default function EventPreviewPanel({ evento, imagen, sourceEl, onClose, user, onNavigate }) {
  const panelRef = useRef(null)
  const imgRef = useRef(null)
  const contentRef = useRef(null)
  const closeRef = useRef(null)
  const closingRef = useRef(false)
  const [ticketQr, setTicketQr] = useState(null)
  const [ticketBusy, setTicketBusy] = useState(false)
  const [ticketError, setTicketError] = useState('')
  const [payWaiting, setPayWaiting] = useState(false)
  const payPollRef = useRef(null)
  const [ticketImg, setTicketImg] = useState(evento?.ticket_imagen_url || '')
  const [ticketImgBusy, setTicketImgBusy] = useState(false)
  const ticketFileRef = useRef(null)
  const canEditTicketImg = user?.rol === 'admin' || user?.rol === 'organizer'

  const isRealEvento = Boolean(evento?.id) && !String(evento.id).startsWith('demo-')
  const canEmit = isRealEvento && (evento?.estado === 'publicado' || !evento?.estado) && user?.rol !== 'staff'

  const precio = Number(evento?.precio || 0)
  const requierePago = precio > 0 && user?.rol !== 'admin' && user?.rol !== 'organizer'

  function stopPayPoll() {
    if (payPollRef.current) {
      clearInterval(payPollRef.current)
      payPollRef.current = null
    }
  }

  // Polling contra el backend (que consulta Mercado Pago) para detectar
  // apenas se apruebe el pago abierto en la pestaña del checkout.
  function startPayPoll(pagoId) {
    stopPayPoll()
    payPollRef.current = setInterval(async () => {
      try {
        const data = await obtenerPago(pagoId)
        if (data?.pago?.estado === 'aprobado') {
          stopPayPoll()
          setPayWaiting(false)
          if (data?.entrada?.token) {
            const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token)
            setTicketQr({ entrada: data.entrada, url, qr: qrDataUrl })
          }
        } else if (data?.pago?.estado === 'rechazado') {
          stopPayPoll()
          setPayWaiting(false)
          setTicketError(data?.pago?.detalle || 'El pago fue rechazado por Mercado Pago')
        }
      } catch {
        // reintentar en el proximo tick
      }
    }, 3000)
  }

  async function handleEmitTicket() {
    if (!isRealEvento || ticketBusy) return
    setTicketBusy(true)
    setTicketError('')
    try {
      if (requierePago) {
        const data = await crearPago(evento.id)
        if (data?.yaPagado) {
          if (data?.entrada?.token) {
            const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token)
            setTicketQr({ entrada: data.entrada, url, qr: qrDataUrl })
          } else if (data?.initPoint) {
            window.location.assign(data.initPoint)
          }
          return
        }
        if (data?.initPoint && data?.pagoId && data?.preferenceId !== 'sandbox') {
          // Checkout real de Mercado Pago: abrirlo en pestaña aparte y esperar
          // la confirmacion por polling, asi el panel queda abierto y la
          // entrada QR aparece sola en cuanto se aprueba el pago.
          const popup = window.open(data.initPoint, '_blank')
          if (!popup) {
            window.location.assign(data.initPoint)
            return
          }
          setPayWaiting(true)
          startPayPoll(data.pagoId)
          return
        }
        if (data?.initPoint) {
          window.location.assign(data.initPoint)
          return
        }
        setTicketError('No se pudo iniciar el pago con Mercado Pago')
        return
      }
      const { entrada } = await createEntrada(evento.id)
      const { url, qrDataUrl } = await renderEntranceQr(entrada.token)
      setTicketQr({ entrada, url, qr: qrDataUrl })
    } catch (err) {
      setTicketError(err.message || 'No se pudo generar la entrada QR')
    } finally {
      setTicketBusy(false)
    }
  }

  async function handleTicketImgSelected(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f || !isRealEvento) return
    if (!f.type.startsWith('image/')) {
      setTicketError('Solo se permiten imagenes')
      return
    }
    setTicketImgBusy(true)
    setTicketError('')
    try {
      const { evento: ev } = await uploadEventoTicketImagen(evento.id, f)
      setTicketImg(ev?.ticket_imagen_url || URL.createObjectURL(f))
    } catch (err) {
      setTicketError(err.message || 'No se pudo subir la imagen')
    } finally {
      setTicketImgBusy(false)
    }
  }

  useEffect(() => {
    const panel = panelRef.current
    const img = imgRef.current
    const content = contentRef.current
    if (!panel || !img || !content) return

    const config = { ...PANEL_CONFIG }
    const clipPaths = getClipPathsForDirection(config.clipPathDirection)
    let cancelled = false
    let isAnimating = true

    // Bloquear el scroll de la pagina mientras el panel esta abierto.
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    gsap.set(img, { clipPath: clipPaths.hide })
    gsap.set(content, { opacity: 0 })
    gsap.set(panel, { opacity: 1, pointerEvents: 'auto' })
    panel.classList.add('is-open')

    const removeMovers = () => {
      document.querySelectorAll('.mover').forEach((m) => m.remove())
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
        path.push({
          left: centerX - width / 2 + wobbleX,
          top: centerY - height / 2 + sineOffset + wobbleY,
          width,
          height,
        })
      }
      return path.slice(1, -1)
    }

    const revealPanel = () => {
      gsap
        .timeline({
          defaults: {
            duration: config.stepDuration * config.panelRevealDurationFactor,
            ease: config.panelRevealEase,
          },
        })
        .fromTo(
          img,
          { clipPath: clipPaths.hide },
          { clipPath: clipPaths.reveal, pointerEvents: 'auto', delay: config.steps * config.stepInterval },
        )
        .fromTo(
          content,
          { y: 25 },
          {
            duration: 1,
            ease: 'expo',
            opacity: 1,
            y: 0,
            delay: config.steps * config.stepInterval,
            onComplete: () => {
              isAnimating = false
            },
          },
          '<-=.2',
        )
    }

    const animateTransition = () => {
      if (!sourceEl) {
        revealPanel()
        return
      }
      const path = generateMotionPath(sourceEl.getBoundingClientRect(), img.getBoundingClientRect(), config.steps)
      const fragment = document.createDocumentFragment()
      path.forEach((step, index) => {
        const mover = document.createElement('div')
        mover.className = 'mover'
        gsap.set(mover, {
          backgroundImage: `url(${imagen})`,
          position: 'fixed',
          left: step.left,
          top: step.top,
          width: step.width,
          height: step.height,
          clipPath: clipPaths.from,
          zIndex: 1000 + index,
          backgroundPosition: '50% 50%',
          rotationZ: gsap.utils.random(-config.rotationRange, config.rotationRange),
        })
        fragment.appendChild(mover)
        gsap
          .timeline({ delay: index * config.stepInterval })
          .fromTo(
            mover,
            { opacity: 0.4, clipPath: clipPaths.hide },
            { opacity: 1, clipPath: clipPaths.reveal, duration: config.stepDuration, ease: config.moverEnterEase },
          )
          .to(mover, { clipPath: clipPaths.from, duration: config.stepDuration, ease: config.moverExitEase }, `+=${config.moverPauseBeforeExit}`)
      })
      document.body.appendChild(fragment)
      gsap.delayedCall(
        config.steps * config.stepInterval + config.stepDuration * 2 + config.moverPauseBeforeExit,
        removeMovers,
      )
      revealPanel()
    }

    const cleanup = () => {
      document.body.style.overflow = prevOverflow
      removeMovers()
      panel.classList.remove('is-open')
      stopPayPoll()
    }

    const close = () => {
      if (isAnimating || closingRef.current) return
      closingRef.current = true
      gsap
        .timeline({
          defaults: { duration: config.stepDuration, ease: 'expo' },
          onComplete: () => {
            cleanup()
            onClose?.()
          },
        })
        .to(panel, { opacity: 0 })
        .set(img, { clipPath: clipPaths.hide })
        .set(content, { opacity: 0, y: 0 })
    }
    closeRef.current = close

    const onKeydown = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKeydown)

    // Precarga la imagen antes de lanzar los movers (igual que el dashboard).
    const preload = new Image()
    const start = () => {
      if (!cancelled) animateTransition()
    }
    preload.onload = start
    preload.onerror = start
    preload.src = imagen

    return () => {
      cancelled = true
      document.removeEventListener('keydown', onKeydown)
      closeRef.current = null
      cleanup()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const nombre = evento?.nombre ?? ''
  const lugar = evento?.lugar || '—'

  return (
    <div className="rip dash-rip-strip rip-preview-root">
      <figure className="panel" role="img" aria-label={`Vista previa de ${nombre}`} ref={panelRef}>
        <img className="panel__img" alt="" ref={imgRef} src={imagen} />
        <figcaption className="panel__content" ref={contentRef}>
          <button
            type="button"
            className="panel__close"
            aria-label="Cerrar vista previa"
            onClick={() => closeRef.current?.()}
          >
            Close
          </button>
          <div className="lolla-header">
            <h2 className="lolla-title">{nombre}</h2>
            <div className="lolla-entrada">ENTRADA</div>
            <span className="lolla-ga">GA</span>
          </div>
          <div className="lolla-ticket">
            <div className="lolla-body">
              <div className="lolla-left">
                <div className="lolla-field">
                  <span>FECHA:</span>
                  <b className="lolla-fecha">{formatFecha(evento?.fecha_hora)}</b>
                </div>
                <div className="lolla-field">
                  <span>LUGAR:</span>
                  {evento?.lugar ? (
                    <button
                      type="button"
                      className="lolla-lugar"
                      onClick={() => openMapModal(eventoMapsQuery(evento), evento.lugar)}
                      style={{ color: 'inherit', textDecoration: 'underline', background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', fontSize: 16 }}
                      title="Ver mapa"
                    >
                      {lugar}
                    </button>
                  ) : (
                    <b className="lolla-lugar" style={{ fontSize: 16 }}>{lugar}</b>
                  )}
                </div>
                <div className="lolla-field">
                  <span>TIPO DE ENTRADA:</span>
                  <b className="lolla-tipo">General</b>
                </div>
                <div className="lolla-field">
                  <span>PRECIO:</span>
                  <b className="lolla-precio">{formatPrecio(evento?.precio)}</b>
                </div>
              </div>
              <div className="lolla-right" style={{ position: 'relative' }}>
                <div className="lolla-n">N° ENTRADA:</div>
                <div className="lolla-num">{formatNumeroEntrada(evento?.id)}</div>
                {ticketImg ? (
                  <img
                    src={ticketImg}
                    alt="Ticket"
                    style={{
                      width: '100%',
                      height: 92,
                      objectFit: 'cover',
                      borderRadius: 4,
                      border: '1px solid rgba(184,255,106,0.25)',
                    }}
                  />
                ) : (
                  <div className="lolla-barcode" aria-hidden="true" />
                )}
                {canEditTicketImg && isRealEvento && (
                  <>
                    <button
                      type="button"
                      onClick={() => ticketFileRef.current?.click()}
                      disabled={ticketImgBusy}
                      style={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        padding: '2px 6px',
                        borderRadius: 6,
                        border: 'none',
                        background: 'rgba(0,0,0,0.65)',
                        color: '#fff',
                        cursor: 'pointer',
                        fontSize: 9,
                        fontWeight: 700,
                      }}
                      aria-label="Cambiar imagen del ticket"
                    >
                      {ticketImgBusy ? '…' : '✎'}
                    </button>
                    <input
                      ref={ticketFileRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleTicketImgSelected}
                    />
                  </>
                )}
                <div className="lolla-scissors">✂</div>
              </div>
            </div>
            <div className="lolla-stage">
              <div className="lolla-stage-img" style={{ backgroundImage: `url(${imagen})` }} />
              <div className="lolla-access">ACCESS</div>
            </div>
            {evento?.lugar && (
              <button
                type="button"
                onClick={() => openMapModal(eventoMapsQuery(evento), evento.lugar)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  margin: '10px 0',
                  padding: '9px 14px',
                  borderRadius: 10,
                  border: '1px solid rgba(184, 255, 106, 0.35)',
                  background: 'rgba(184, 255, 106, 0.08)',
                  color: '#b8ff6a',
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  width: '100%',
                }}
              >
                📍 Ver ubicación en el mapa
              </button>
            )}
            <div className="lolla-footer">
              {canEmit ? (
                <button
                  type="button"
                  className="lolla-reserva"
                  style={{ border: 'none', cursor: 'pointer' }}
                  disabled={ticketBusy || payWaiting}
                  onClick={handleEmitTicket}
                >
                  {ticketBusy
                    ? (requierePago ? 'ABRIENDO MERCADO PAGO…' : 'GENERANDO QR…')
                    : payWaiting
                      ? 'ESPERANDO EL PAGO…'
                      : (requierePago ? `★ PAGAR ${formatPrecio(precio)} ★` : '★ OBTENER ENTRADA QR ★')}
                </button>
              ) : (
                <span className="lolla-reserva">★ RESERVA TU ENTRADA ★</span>
              )}
              <span className="lolla-cut">✂</span>
            </div>
            {payWaiting && !ticketQr && (
              <p style={{ margin: '6px 0 0', textAlign: 'center', fontSize: 11, color: '#b8ff6a', lineHeight: 1.5 }}>
                Completá el pago con dinero real en la pestaña de Mercado Pago: tu entrada QR aparece acá sola cuando se apruebe.
              </p>
            )}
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
                      closeRef.current?.()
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
    </div>
  )
}
