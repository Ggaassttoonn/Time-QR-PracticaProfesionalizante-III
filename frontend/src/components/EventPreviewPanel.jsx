import { useEffect, useRef } from 'react'
import gsap from 'gsap'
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
export default function EventPreviewPanel({ evento, imagen, sourceEl, onClose }) {
  const panelRef = useRef(null)
  const imgRef = useRef(null)
  const contentRef = useRef(null)
  const closeRef = useRef(null)
  const closingRef = useRef(false)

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
        <figcaption className="panel__content">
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
                  <b className="lolla-lugar">{lugar}</b>
                </div>
                <div className="lolla-field">
                  <span>TIPO DE ENTRADA:</span>
                  <b className="lolla-tipo">General</b>
                </div>
                <div className="lolla-field">
                  <span>PRECIO:</span>
                  <b className="lolla-precio">$85.000</b>
                </div>
              </div>
              <div className="lolla-right">
                <div className="lolla-n">N° ENTRADA:</div>
                <div className="lolla-num">{formatNumeroEntrada(evento?.id)}</div>
                <div className="lolla-barcode" aria-hidden="true" />
                <div className="lolla-scissors">✂</div>
              </div>
            </div>
            <div className="lolla-stage">
              <div className="lolla-stage-img" style={{ backgroundImage: `url(${imagen})` }} />
              <div className="lolla-access">ACCESS</div>
            </div>
            <div className="lolla-footer">
              <span className="lolla-reserva">★ RESERVA TU ENTRADA ★</span>
              <span className="lolla-cut">✂</span>
            </div>
          </div>
        </figcaption>
      </figure>
    </div>
  )
}
