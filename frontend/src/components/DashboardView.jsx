import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import imagesLoaded from 'imagesloaded'
import Brand from './Brand'
import { useMouseParallax, useScrollParallax } from '../hooks/useParallax'
import './styles/dashboard.css'
import './styles/premium.css'
import './styles/god.css'
import './styles/repeating.css'

function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const NAV = [
  { label: 'Panel', href: '/dashboard', active: true, d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Entradas', href: '#', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
  { label: 'Admins', href: '#', d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']

const PHONE_SCREEN = '/Diseños/app-login-timeqr.png'

function PhoneMockup() {
  return <img className="dash-app" src={PHONE_SCREEN} alt="App de login" />
}

// ── Shane Weber · effect 01 (de Dashboard.prub.jsx) ──
const SHANE_IMAGES = [
  '/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg',
  '/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg',
  '/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg',
  '/Diseños/watermarked_img_9784656567511527941.jpg',
  '/Diseños/watermarked_img_8175126653370964177.jpg',
  '/Diseños/portal-del-impenetrable.jpg',
  '/Diseños/footer.jpg',
  '/Diseños/app-login-timeqr.png',
]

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

function ShaneWeberStrip() {
  const ripRef = useRef(null)
  const apiRef = useRef(null)
  const gridRef = useRef(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(true)

  const updateArrows = () => {
    const el = gridRef.current
    if (!el) return
    setCanScrollPrev(el.scrollLeft > 8)
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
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
      document.body.style.touchAction = 'none'
    }
    const unlockScroll = () => {
      lenis.start()
      document.body.style.overflow = ''
      document.body.style.touchAction = ''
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
    const onClose = (e) => { e.preventDefault(); e.stopPropagation(); resetView() }
    const onKeydown = (e) => { if (e.key === 'Escape' && isPanelOpen && !isAnimating) resetView() }
    apiRef.current = { open: onGridItemClick, close: resetView }
    document.addEventListener('keydown', onKeydown)
    panelContent.querySelector('.panel__close')?.addEventListener('click', onClose)
    const     lenis = new Lenis({ lerp: 0.1 })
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
      panelContent.querySelector('.panel__close')?.removeEventListener('click', onClose)
      gridEl?.removeEventListener('scroll', updateArrows)
      window.removeEventListener('resize', updateArrows)
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      document.body.style.overflow = ''
      document.body.style.touchAction = ''
      root.classList.remove('loading')
      document.querySelectorAll('.mover').forEach((m) => m.remove())
      panel.classList.remove('is-open')
    }
  }, [])

  const handleItemClick = (e) => { apiRef.current?.open(e.currentTarget) }

  return (
    <section id="eventos" className="rip loading dash-rip-strip" ref={ripRef} aria-label="Eventos — Repeating Image Transition">
      <div className="rip-gallery">
        <div className="heading">
          <h2 className="heading__title">Eventos</h2>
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
            {SHANE_ITEMS.map((item, i) => {
              const src = SHANE_IMAGES[i % SHANE_IMAGES.length]
              return (
                <figure key={`${item.title}-${i}`} className="grid__item" role="img" aria-labelledby={`shane-cap-${i}`} onClick={handleItemClick}>
                  <div className="grid__item-image" style={{ backgroundImage: `url(${src})` }} />
                  <figcaption className="grid__item-caption" id={`shane-cap-${i}`}>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </figcaption>
                </figure>
              )
            })}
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
          <div className="lolla-ticket" aria-hidden="false">
            <div className="lolla-header">
              <h2 className="lolla-title">LOLLAPALOOZA</h2>
              <div className="lolla-entrada">ENTRADA</div>
              <span className="lolla-ga">GA</span>
            </div>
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
              <span className="lolla-reserva">★ RESERVA TU ENTRADA ★</span>
              <span className="lolla-cut">✂</span>
            </div>
          </div>
          <button type="button" className="panel__close" aria-label="Close preview">Close</button>
        </figcaption>
      </figure>
    </section>
  )
}

const HOME_TILT_MAX = 14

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

export default function DashboardView({ user: _user, onLogout, theme, onOpenPalette }) {
  const scrollParallax = useScrollParallax(0.22)
  const mouse = useMouseParallax(10)
  const [isFlipping, setIsFlipping] = useState(false)
  const [circle, setCircle] = useState({ x: 50, y: 50 })

  function handleThemeToggle(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setCircle({ x, y })
    setIsFlipping(true)
    theme?.toggle(e)
    window.setTimeout(() => setIsFlipping(false), 700)
  }

  return (
    <main className="dash-wrap">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <nav className="dash-nav glass-nav" aria-label="Navegación">
        <div className="dash-nav-inner">
          <div className="dash-nav-links">
            {NAV.map((item) => (
              <a
                key={item.label}
                className={`dash-link${item.active ? ' active' : ''}`}
                href={item.href}
                onClick={(e) => {
                  if (item.href.startsWith('#')) {
                    e.preventDefault()
                    if (item.href === '#') return
                    document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                }}
              >
                <Icon d={item.d} />
                {item.label}
              </a>
            ))}
          </div>
          <div className="dash-nav-actions">
            {theme && (
              <button
                className={`theme-toggle${isFlipping ? ' is-flipping' : ''}`}
                onClick={handleThemeToggle}
                aria-label="Cambiar tema"
                style={{ '--circle-x': `${circle.x}%`, '--circle-y': `${circle.y}%` }}
              >
                <span className="theme-toggle__icon-wrap" aria-hidden="true">
                  <svg
                    key={theme.isDark ? 'dark' : 'light'}
                    className="theme-toggle__icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    {theme.isDark ? (
                      <path d="M12 3a6 6 0 0 0 9 9c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9z" />
                    ) : (
                      <g>
                        <circle cx="12" cy="12" r="5" />
                        <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                      </g>
                    )}
                  </svg>
                </span>
                <span className="theme-toggle__label">{theme.isDark ? 'Modo claro' : 'Modo oscuro'}</span>
              </button>
            )}
            <button className="kbd-hint kbd-hint--inline" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
              <span>⌘</span> <kbd>Ctrl+K</kbd>
            </button>
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </nav>

      <section className="dash-main">
        <div className="dash-hero parallax">
          <img
            className="hero-a"
            src="/Diseños/watermarked_img_9784656567511527941.jpg"
            alt="Banner 1"
            style={{ transform: `translate3d(0, ${scrollParallax * 0.35}px, 0) scale(1.06)` }}
          />
          <img
            className="hero-b"
            src="/Diseños/watermarked_img_8175126653370964177.jpg"
            alt="Banner 2"
            style={{ transform: `translate3d(0, ${scrollParallax * 0.18}px, 0) scale(1.06)` }}
          />
          <div
            className="dash-brand"
            aria-label="Time QR"
            style={{ transform: `translate3d(${mouse.x * 0.6}px, ${mouse.y * 0.6}px, 0)` }}
          >
            <Brand />
            <span className="dash-tagline">Sencillo y rápido</span>
          </div>
          <div style={{ transform: `translate3d(${mouse.x * -0.9}px, ${mouse.y * -0.5}px, 0)` }}>
            <PhoneMockup />
          </div>
        </div>

        <ShaneWeberStrip />

        <TiltFooter />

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
              <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="social-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /></svg>
              </a>
              <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X" className="social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 3H22l-6.9 7.9L23 21h-6.2l-4.8-6.3L6.5 21H3.4l7.4-8.5L3 3h6.4l4.3 5.7L18.9 3Z" /></svg>
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h3V3h-3c-2.76 0-5 2.24-5 5v3H6v4h3v5h4v-5h3l1-4h-4V8c0-.55.45-1 1-1Z" /></svg>
              </a>
              <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok" className="social-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M16 8a4 4 0 0 1 3 1.5V5a6 6 0 0 0-3-1 6 6 0 0 0-6 6v8a4 4 0 1 0 4-4V8Z" /></svg>
              </a>
            </div>
          </div>
        </footer>
      </section>
    </main>
  )
}