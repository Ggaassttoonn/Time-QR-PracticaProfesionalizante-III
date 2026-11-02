import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import imagesLoaded from 'imagesloaded'
import Brand from './Brand'
import './styles/prub.css'
import './styles/repeating.css'

const TOKENS = [
  { name: '--bg', value: 'var(--bg)' },
  { name: '--card-bg', value: 'var(--card-bg)' },
  { name: '--panel-bg', value: 'var(--panel-bg)' },
  { name: '--text', value: 'var(--text)' },
  { name: '--text-soft', value: 'var(--text-soft)' },
  { name: '--text-faint', value: 'var(--text-faint)' },
  { name: '--border', value: 'var(--border)' },
  { name: '--accent', value: 'var(--accent)' },
  { name: '--danger', value: 'var(--danger)' },
  { name: '--ok', value: 'var(--ok)' },
  { name: '--glass-bg', value: 'var(--glass-bg)' },
  { name: '--glass-border', value: 'var(--glass-border)' },
]

const IMAGES = [
  '/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg',
  '/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg',
  '/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg',
  '/Diseños/watermarked_img_9784656567511527941.jpg',
  '/Diseños/watermarked_img_8175126653370964177.jpg',
  '/Diseños/portal-del-impenetrable.jpg',
  '/Diseños/footer.jpg',
  '/Diseños/app-login-timeqr.png',
]

const EFFECT_02 = {
  'data-steps': 8,
  'data-rotation-range': 7,
  'data-step-interval': 0.05,
  'data-mover-pause-before-exit': 0.25,
  'data-mover-enter-ease': 'sine.in',
  'data-mover-exit-ease': 'power2',
  'data-panel-reveal-ease': 'power2',
}

const EFFECT_03 = {
  'data-steps': 10,
  'data-step-duration': 0.3,
  'data-path-motion': 'sine',
  'data-sine-amplitude': 300,
  'data-clip-path-direction': 'left-right',
  'data-auto-adjust-horizontal-clip-path': 'true',
  'data-step-interval': 0.07,
  'data-mover-pause-before-exit': 0.3,
  'data-mover-enter-ease': 'sine',
  'data-mover-exit-ease': 'power4',
  'data-panel-reveal-ease': 'power4',
  'data-panel-reveal-duration-factor': 4,
}

const EFFECT_04 = {
  'data-steps': 4,
  'data-clip-path-direction': 'bottom-top',
  'data-step-duration': 0.25,
  'data-step-interval': 0.06,
  'data-mover-pause-before-exit': 0.2,
  'data-mover-enter-ease': 'sine.in',
  'data-mover-exit-ease': 'expo',
  'data-panel-reveal-ease': 'expo',
  'data-panel-reveal-duration-factor': 4,
  'data-mover-blend-mode': 'hard-light',
}

const GALLERIES = [
  {
    title: 'Shane Weber',
    meta: 'effect 01: straight linear paths, smooth easing, clean timing, minimal rotation.',
    attrs: {},
    items: [
      { title: 'Drift — A04', desc: 'Model: Amelia Hart' },
      { title: 'Veil — K18', desc: 'Model: Irina Volkova' },
      { title: 'Ember — M45', desc: 'Model: Charlotte Byrne' },
      { title: 'Gleam — S12', desc: 'Model: Anastasia Morozova' },
      { title: 'Bloom — J29', desc: 'Model: Eva Ramirez' },
      { title: 'Whisper — V87', desc: 'Model: Milana Petrova' },
      { title: 'Trace — Z05', desc: 'Model: Sofia Carter' },
      { title: 'Flicker — Q62', desc: 'Model: Alina Kuznetsova' },
      { title: 'Grain — H71', desc: 'Model: Isabella Novak' },
      { title: 'Pulse — B90', desc: 'Model: Daria Sokolova' },
      { title: 'Mist — L36', desc: 'Model: Victoria Fields' },
      { title: 'Shard — Y22', desc: 'Model: Natalia Popova & Emily Stone' },
      { title: 'Vapor — X79', desc: 'Model: Yulia Orlova' },
      { title: 'Glow — F13', desc: 'Model: Camila Ford' },
      { title: 'Flux — N48', desc: 'Model: Sofia Mikhailova' },
      { title: 'Spire — C65', desc: 'Model: Ava Bennett' },
    ],
  },
  {
    title: 'Manika Jorge',
    meta: 'effect 02: Adjusts mover count, rotation, timing, and animation feel.',
    attrs: EFFECT_02,
    items: [
      { title: 'Driftwood — W50', desc: 'Model: Valeria Smirnova' },
      { title: 'Fold — T81', desc: 'Model: Emma Chase' },
      { title: 'Shroud — E26', desc: 'Model: Marina Belova' },
      { title: 'Ripple — P34', desc: 'Model: Chloe Martin' },
      { title: 'Fray — U07', desc: 'Model: Alexandra Dmitrieva' },
      { title: 'Wane — R52', desc: 'Model: Isabella Moore' },
      { title: 'Tide — S33', desc: 'Model: Ksenia Egorova' },
      { title: 'Rift — G08', desc: 'Model: Mia Anderson' },
      { title: 'Spool — H94', desc: 'Model: Anna Mikhailova' },
      { title: 'Glitch — M70', desc: 'Model: Emily Brown' },
      { title: 'Slip — F02', desc: 'Model: Ekaterina Ivanova' },
      { title: 'Husk — C15', desc: 'Model: Olivia Reed' },
      { title: 'Blur — V86', desc: 'Model: Sofia Lebedeva' },
      { title: 'Fracture — A63', desc: 'Model: Harper Gray' },
      { title: 'Mote — Y39', desc: 'Model: Elizaveta Petrova' },
      { title: 'Aura — K21', desc: 'Model: Lily Cooper' },
    ],
  },
  {
    title: 'Angela Wong',
    meta: 'effect 03: Big arcs, smooth start, powerful snap, slow reveal.',
    attrs: EFFECT_03,
    items: [
      { title: 'Whorl — B45', desc: 'Model: Anastasia Volkova' },
      { title: 'Flicker — D17', desc: 'Model: Sophia White' },
      { title: 'Gleam — Z58', desc: 'Model: Polina Sokolova' },
      { title: 'Shard — J03', desc: 'Model: Ava Mitchell' },
      { title: 'Trace — Q29', desc: 'Model: Maria Ivanenko' },
      { title: 'Crush — W92', desc: 'Model: Ella Foster' },
      { title: 'Veil — X16', desc: 'Model: Yulia Morozova' },
      { title: 'Clasp — S84', desc: 'Model: Charlotte Hayes' },
      { title: 'Flint — T66', desc: 'Model: Viktoria Kuznetsova' },
      { title: 'Spire — E49', desc: 'Model: Amelia Parker' },
      { title: 'Plume — N22', desc: 'Model: Daria Smirnova' },
      { title: 'Hollow — B75', desc: 'Model: Zoe Adams' },
      { title: 'Brume — K10', desc: 'Model: Anastasiya Orlova' },
      { title: 'Crave — F37', desc: 'Model: Mia Bennett' },
      { title: 'Quiver — R19', desc: 'Model: Natalia Volkova' },
      { title: 'Fathom — L52', desc: 'Model: Isabella Young' },
    ],
  },
  {
    title: 'Kaito Nakamo',
    meta: 'effect 04: Quick upward motion with bold blending and smooth slow reveal.',
    attrs: EFFECT_04,
    items: [
      { title: 'Pulse — D61', desc: 'Model: Sofia Makarova' },
      { title: 'Fade — P42', desc: 'Model: Scarlett James' },
      { title: 'Wisp — T14', desc: 'Model: Ekaterina Romanova' },
      { title: 'Fragment — G77', desc: 'Model: Aria Robinson' },
      { title: 'Spiral — Y24', desc: 'Model: Daria Petrova' },
      { title: 'Trace — Z85', desc: 'Model: Chloe Evans' },
      { title: 'Flare — C11', desc: 'Model: Sofia Orlova' },
      { title: 'Chasm — R05', desc: 'Model: Grace Walker' },
      { title: 'Bloom — N38', desc: 'Model: Yana Melnikova' },
      { title: 'Shard — W20', desc: 'Model: Mila Scott' },
      { title: 'Mist — S12', desc: 'Model: Natalia Ivanova' },
      { title: 'Crush — E31', desc: 'Model: Ava Thompson' },
      { title: 'Ripple — F68', desc: 'Model: Anastasia Novikova' },
      { title: 'Gossamer — A07', desc: 'Model: Madison Brooks' },
      { title: 'Floe — K96', desc: 'Model: Ekaterina Smirnova' },
      { title: 'Shiver — V44', desc: 'Model: Emily Robinson' },
    ],
  },
]

const CONFIG = {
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

// ── Sticky Hero Reveal · preview con el hero del dashboard principal ──
// Replica visual del hero de DashboardView (sin tocarlo): al scrollear,
// el contenido sube por encima del hero fijo (reveal) con parallax.
// Solo vive en /prub.
const STICKY_PREVIEW_EVENTOS = [
  { img: IMAGES[3], t: 'Festival Norte', d: 'Predio Central · 21 mar' },
  { img: IMAGES[4], t: 'Noche Neon', d: 'Galpón Sur · 28 mar' },
  { img: IMAGES[5], t: 'Feria Impenetrable', d: 'Chaco · 04 abr' },
]

function StickyHeroPreview() {
  const wrapRef = useRef(null)
  const mediaRef = useRef(null)
  const contentRef = useRef(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const media = mediaRef.current
    const content = contentRef.current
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

  return (
    <section className="prub-sticky-section" aria-label="Preview Sticky Hero Reveal">
      <p className="prub-sticky-eyebrow">Preview · Sticky Hero Reveal — el dashboard principal no se modifica</p>
      <h2 className="prub-sticky-title">Así quedaría en el dashboard principal</h2>
      <p className="prub-sticky-sub">
        Hero fijo del dashboard (mismas imágenes, marca y mockup) + contenido que lo revela al scrollear.
        Scrolleá para ver el efecto.
      </p>

      <div className="prub-sticky-reveal" ref={wrapRef}>
        <div className="prub-sticky-hero">
          <div className="prub-sticky-media" ref={mediaRef} aria-hidden="true">
            <img className="prub-sticky-a" src="/Diseños/watermarked_img_9784656567511527941.jpg" alt="" />
            <img className="prub-sticky-b" src="/Diseños/watermarked_img_8175126653370964177.jpg" alt="" />
          </div>
          <div className="prub-sticky-content" ref={contentRef}>
            <Brand />
            <span className="prub-sticky-tagline">Sencillo y rápido</span>
          </div>
          <img className="prub-sticky-phone" src="/Diseños/app-login-timeqr.png" alt="App de login" />
          <span className="prub-sticky-hint" aria-hidden="true">Scrolleá ↓</span>
        </div>

        <div className="prub-sticky-body">
          <h3 className="prub-sticky-h3">Eventos</h3>
          <div className="prub-sticky-events">
            {STICKY_PREVIEW_EVENTOS.map((ev) => (
              <figure key={ev.t} className="prub-sticky-event">
                <div style={{ backgroundImage: `url(${ev.img})` }} />
                <figcaption>
                  <strong>{ev.t}</strong>
                  <span>{ev.d}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <h3 className="prub-sticky-h3">Categorías</h3>
          <div className="prub-sticky-cats">
            {[
              { t: 'Estacionamientos', d: 'Playas, cupos y ocupación por evento.' },
              { t: 'Catering', d: 'Catálogo maestro de servicios gastronómicos.' },
              { t: 'Entradas', d: 'Tickets emitidos y validación QR en puerta.' },
            ].map((c) => (
              <article key={c.t} className="prub-sticky-cat">
                <span>Preview</span>
                <strong>{c.t}</strong>
                <p>{c.d}</p>
              </article>
            ))}
          </div>
          <p className="prub-sticky-note">© 2026 TimeQR — preview solo en /prub</p>
        </div>
      </div>
    </section>
  )
}

// ── Hero Fade on Scroll · preview con el hero del dashboard principal ──
// El hero scrollea normal pero su contenido se atenúa y sube al salir,
// la imagen hace zoom-out leve. Solo vive en /prub.
const FADE_PREVIEW_EVENTOS = [
  { img: IMAGES[5], t: 'Feria Impenetrable', d: 'Chaco · 04 abr' },
  { img: IMAGES[3], t: 'Festival Norte', d: 'Predio Central · 21 mar' },
  { img: IMAGES[4], t: 'Noche Neon', d: 'Galpón Sur · 28 mar' },
]

function HeroFadePreview() {
  const heroRef = useRef(null)
  const mediaRef = useRef(null)
  const contentRef = useRef(null)
  const phoneRef = useRef(null)

  useEffect(() => {
    const hero = heroRef.current
    const media = mediaRef.current
    const content = contentRef.current
    const phone = phoneRef.current
    if (!hero || !media || !content) return
    let raf = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function update() {
      raf = 0
      const rect = hero.getBoundingClientRect()
      const h = rect.height || 1
      // 0 = hero entrando/visible, 1 = hero totalmente scrolleado fuera
      const progress = Math.min(1, Math.max(0, -rect.top / (h * 0.85)))
      if (!reduced) {
        media.style.transform = `scale(${1.12 - progress * 0.12}) translate3d(0, ${progress * 90}px, 0)`
        media.style.opacity = String(1 - progress * 0.55)
        content.style.transform = `translate3d(0, ${progress * -110}px, 0)`
        content.style.opacity = String(1 - progress * 1.05)
        content.style.filter = progress > 0.02 ? `blur(${(progress * 6).toFixed(2)}px)` : 'none'
        if (phone) {
          phone.style.transform = `translate3d(0, ${progress * -60}px, 0)`
          phone.style.opacity = String(1 - progress * 1.2)
        }
      } else {
        media.style.transform = ''
        media.style.opacity = '1'
        content.style.transform = ''
        content.style.opacity = '1'
        content.style.filter = 'none'
        if (phone) {
          phone.style.transform = ''
          phone.style.opacity = '1'
        }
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

  return (
    <section className="prub-fade-section" aria-label="Preview Hero Fade on Scroll">
      <p className="prub-fade-eyebrow">Preview · Hero Fade on Scroll — el dashboard principal no se modifica</p>
      <h2 className="prub-fade-title">Así quedaría el fade en el dashboard principal</h2>
      <p className="prub-fade-sub">
        Mismo hero del dashboard: al scrollear, el texto se eleva y se atenúa,
        el mockup lo sigue y la imagen hace zoom-out leve. Scrolleá para verlo.
      </p>

      <div className="prub-fade-hero" ref={heroRef}>
        <div className="prub-fade-media" ref={mediaRef} aria-hidden="true">
          <img className="prub-fade-a" src="/Diseños/watermarked_img_9784656567511527941.jpg" alt="" />
          <img className="prub-fade-b" src="/Diseños/watermarked_img_8175126653370964177.jpg" alt="" />
        </div>
        <div className="prub-fade-content" ref={contentRef}>
          <Brand />
          <span className="prub-fade-tagline">Sencillo y rápido</span>
        </div>
        <img
          ref={phoneRef}
          className="prub-fade-phone"
          src="/Diseños/app-login-timeqr.png"
          alt="App de login"
        />
        <span className="prub-fade-hint" aria-hidden="true">Scrolleá ↓</span>
      </div>

      <div className="prub-fade-body">
        <h3 className="prub-fade-h3">Eventos</h3>
        <div className="prub-fade-events">
          {FADE_PREVIEW_EVENTOS.map((ev) => (
            <figure key={ev.t} className="prub-fade-event">
              <div style={{ backgroundImage: `url(${ev.img})` }} />
              <figcaption>
                <strong>{ev.t}</strong>
                <span>{ev.d}</span>
              </figcaption>
            </figure>
          ))}
        </div>

        <h3 className="prub-fade-h3">Categorías</h3>
        <div className="prub-fade-cats">
          {[
            { t: 'Estacionamientos', d: 'Playas, cupos y ocupación por evento.' },
            { t: 'Catering', d: 'Catálogo maestro de servicios gastronómicos.' },
            { t: 'Entradas', d: 'Tickets emitidos y validación QR en puerta.' },
          ].map((c) => (
            <article key={c.t} className="prub-fade-cat">
              <span>Preview</span>
              <strong>{c.t}</strong>
              <p>{c.d}</p>
            </article>
          ))}
        </div>
        <p className="prub-fade-note">© 2026 TimeQR — preview solo en /prub</p>
      </div>
    </section>
  )
}

export default function DashboardPrub({ theme }) {
  const ripRef = useRef(null)
  const apiRef = useRef(null)

  useEffect(() => {
    const root = ripRef.current
    if (!root) return

    const originalConfig = { ...CONFIG }
    const config = { ...CONFIG }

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
      if (item.dataset.moverPauseBeforeExit)
        overrides.moverPauseBeforeExit = parseFloat(item.dataset.moverPauseBeforeExit)
      if (item.dataset.panelRevealEase) overrides.panelRevealEase = item.dataset.panelRevealEase
      if (item.dataset.gridItemEase) overrides.gridItemEase = item.dataset.gridItemEase
      if (item.dataset.moverEnterEase) overrides.moverEnterEase = item.dataset.moverEnterEase
      if (item.dataset.moverExitEase) overrides.moverExitEase = item.dataset.moverExitEase
      if (item.dataset.panelRevealDurationFactor)
        overrides.panelRevealDurationFactor = parseFloat(item.dataset.panelRevealDurationFactor)
      if (item.dataset.clickedItemDurationFactor)
        overrides.clickedItemDurationFactor = parseFloat(item.dataset.clickedItemDurationFactor)
      if (item.dataset.gridItemStaggerFactor)
        overrides.gridItemStaggerFactor = parseFloat(item.dataset.gridItemStaggerFactor)
      if (item.dataset.moverBlendMode) overrides.moverBlendMode = item.dataset.moverBlendMode
      if (item.dataset.pathMotion) overrides.pathMotion = item.dataset.pathMotion
      if (item.dataset.sineAmplitude) overrides.sineAmplitude = parseFloat(item.dataset.sineAmplitude)
      if (item.dataset.sineFrequency) overrides.sineFrequency = parseFloat(item.dataset.sineFrequency)
      if (item.dataset.autoAdjustHorizontalClipPath)
        overrides.autoAdjustHorizontalClipPath = item.dataset.autoAdjustHorizontalClipPath === 'true'
      return overrides
    }

    const hideFrame = () => {
      gsap.to(frame, {
        opacity: 0,
        duration: 0.5,
        ease: 'sine.inOut',
        pointerEvents: 'none',
      })
    }

    const showFrame = () => {
      gsap.to(frame, {
        opacity: 1,
        duration: 0.5,
        ease: 'sine.inOut',
        pointerEvents: 'auto',
      })
    }

    const positionPanelBasedOnClick = (clickedItem) => {
      const centerX = getElementCenter(clickedItem).x
      const windowHalf = window.innerWidth / 2
      const isLeftSide = centerX < windowHalf

      if (isLeftSide) panel.classList.add('panel--right')
      else panel.classList.remove('panel--right')

      if (config.autoAdjustHorizontalClipPath) {
        if (config.clipPathDirection === 'left-right' || config.clipPathDirection === 'right-left') {
          config.clipPathDirection = isLeftSide ? 'left-right' : 'right-left'
        }
      }
    }

    const extractItemData = (item) => {
      const imgDiv = item.querySelector('.grid__item-image')
      const caption = item.querySelector('figcaption')
      return {
        imgURL: imgDiv.style.backgroundImage,
        title: caption.querySelector('h3').textContent,
        desc: caption.querySelector('p').textContent,
      }
    }

    const setPanelContent = ({ imgURL, title, desc }) => {
      panelImg.style.backgroundImage = imgURL
      panel.querySelector('h3').textContent = title
      panel.querySelector('p').textContent = desc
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
        duration: (i, el) =>
          el === clickedItem ? config.stepDuration * config.clickedItemDurationFactor : 0.3,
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
      const cleanupDelay =
        config.steps * config.stepInterval + config.stepDuration * 2 + config.moverPauseBeforeExit
      gsap.delayedCall(cleanupDelay, () => movers.forEach((m) => m.remove()))
    }

    const generateMotionPath = (startRect, endRect, steps) => {
      const path = []
      const fullSteps = steps + 2
      const startCenter = {
        x: startRect.left + startRect.width / 2,
        y: startRect.top + startRect.height / 2,
      }
      const endCenter = {
        x: endRect.left + endRect.width / 2,
        y: endRect.top + endRect.height / 2,
      }

      for (let i = 0; i < fullSteps; i++) {
        const t = i / (fullSteps - 1)
        const width = lerp(startRect.width, endRect.width, t)
        const height = lerp(startRect.height, endRect.height, t)
        const centerX = lerp(startCenter.x, endCenter.x, t)
        const centerY = lerp(startCenter.y, endCenter.y, t)

        const sineOffset =
          config.pathMotion === 'sine' ? Math.sin(t * config.sineFrequency) * config.sineAmplitude : 0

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

    const revealPanel = (endImg) => {
      const clipPaths = getClipPathsForDirection(config.clipPathDirection)

      panel.classList.add('is-open')
      gsap.set(panelContent, { opacity: 0 })
      gsap.set(panel, { opacity: 1, pointerEvents: 'auto' })

      gsap
        .timeline({
          defaults: {
            duration: config.stepDuration * config.panelRevealDurationFactor,
            ease: config.panelRevealEase,
          },
        })
        .fromTo(
          endImg,
          { clipPath: clipPaths.hide },
          {
            clipPath: clipPaths.reveal,
            pointerEvents: 'auto',
            delay: config.steps * config.stepInterval,
          },
        )
        .fromTo(
          panelContent,
          { y: 25 },
          {
            duration: 1,
            ease: 'expo',
            opacity: 1,
            y: 0,
            delay: config.steps * config.stepInterval,
            onComplete: () => {
              isAnimating = false
              isPanelOpen = true
            },
          },
          '<-=.2',
        )
    }

    const animateTransition = (startEl, endEl, imgURL) => {
      hideFrame()

      const path = generateMotionPath(
        startEl.getBoundingClientRect(),
        endEl.getBoundingClientRect(),
        config.steps,
      )
      const fragment = document.createDocumentFragment()
      const clipPaths = getClipPathsForDirection(config.clipPathDirection)

      path.forEach((step, index) => {
        const mover = document.createElement('div')
        mover.className = 'mover'
        gsap.set(mover, createMoverStyle(step, index, imgURL))
        fragment.appendChild(mover)

        const delay = index * config.stepInterval
        gsap
          .timeline({ delay })
          .fromTo(
            mover,
            { opacity: 0.4, clipPath: clipPaths.hide },
            {
              opacity: 1,
              clipPath: clipPaths.reveal,
              duration: config.stepDuration,
              ease: config.moverEnterEase,
            },
          )
          .to(
            mover,
            {
              clipPath: clipPaths.from,
              duration: config.stepDuration,
              ease: config.moverExitEase,
            },
            `+=${config.moverPauseBeforeExit}`,
          )
      })

      document.body.appendChild(fragment)
      scheduleCleanup(document.querySelectorAll('.mover'))
      revealPanel(endEl)
    }

    const onGridItemClick = (item) => {
      if (isAnimating) return
      isAnimating = true
      currentItem = item

      const overrides = extractItemConfigOverrides(item)
      Object.assign(config, overrides)

      positionPanelBasedOnClick(item)

      const { imgURL, title, desc } = extractItemData(item)
      setPanelContent({ imgURL, title, desc })

      const allItems = root.querySelectorAll('.grid__item')
      const delays = computeStaggerDelays(item, allItems)
      animateGridItems(allItems, item, delays)
      animateTransition(item.querySelector('.grid__item-image'), panelImg, imgURL)
    }

    const resetView = () => {
      if (isAnimating) return
      isAnimating = true

      const allItems = root.querySelectorAll('.grid__item')
      const delays = computeStaggerDelays(currentItem, allItems)

      gsap
        .timeline({
          defaults: { duration: config.stepDuration, ease: 'expo' },
          onComplete: () => {
            panel.classList.remove('panel--right', 'is-open')
            isAnimating = false
            isPanelOpen = false
          },
        })
        .to(panel, { opacity: 0 })
        .add(showFrame, 0)
        .set(panel, { opacity: 0, pointerEvents: 'none' })
        .set(panelImg, { clipPath: 'inset(0% 0% 100% 0%)' })
        .set(allItems, { clipPath: 'none', opacity: 0, scale: 0.8 }, 0)
        .to(
          allItems,
          {
            opacity: 1,
            scale: 1,
            delay: (i) => delays[i],
          },
          '>',
        )

      Object.assign(config, originalConfig)
    }

    const onClose = (e) => {
      e.preventDefault()
      e.stopPropagation()
      resetView()
    }

    const onKeydown = (e) => {
      if (e.key === 'Escape' && isPanelOpen && !isAnimating) resetView()
    }

    apiRef.current = { open: onGridItemClick, close: resetView }
    document.addEventListener('keydown', onKeydown)
    panelContent.querySelector('.panel__close')?.addEventListener('click', onClose)

    const lenis = new Lenis({ lerp: 0.1 })
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const reveal = () => {
      if (cancelled) return
      root.classList.remove('loading')
    }
    const fallback = window.setTimeout(reveal, 1200)
    imagesLoaded(root.querySelectorAll('.grid__item-image'), { background: true }, reveal)

    return () => {
      cancelled = true
      apiRef.current = null
      window.clearTimeout(fallback)
      document.removeEventListener('keydown', onKeydown)
      panelContent.querySelector('.panel__close')?.removeEventListener('click', onClose)
      gsap.ticker.remove(raf)
      gsap.ticker.lagSmoothing(500, 33)
      lenis.destroy()
      root.classList.remove('loading')
      document.querySelectorAll('.mover').forEach((m) => m.remove())
      panel.classList.remove('panel--right', 'is-open')
    }
  }, [])

  const handleItemClick = (e) => {
    apiRef.current?.open(e.currentTarget)
  }

  return (
    <main className="prub-wrap">
      <section className="verity" aria-label="Estilo Verity & Co">
        <p className="verity__kicker">Crafted with care. Designed to last.</p>
        <h2 className="verity__title">Un organizador de fiestas,<br />creado con corazón.</h2>
        <p className="verity__lead">
          Durante generaciones, crear experiencias fue parte de nuestra historia. Hoy el equipo sigue
          construyendo eventos pensados para durar, con oficio y sentido del lugar.
        </p>
        <a className="verity__cta" href="#">Encontrá tu próximo evento</a>

        <div className="verity__stories">
          {[
            { img: '/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg', name: 'Pamela', place: 'St Stephens Place, Skipton' },
            { img: '/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg', name: 'Bethany', place: 'The Grosvenor, Worsthorne' },
            { img: '/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg', name: 'Ana', place: 'Oaks, Skipton' },
          ].map((s) => (
            <figure key={s.name} className="verity__story">
              <div style={{ backgroundImage: `url(${s.img})` }} />
              <figcaption>
                <h3>{s.name}</h3>
                <p>{s.place}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="verity__homes">
          <h2 className="verity__h2">Destacados del mes</h2>
          <div className="verity__homes-grid">
            {[
              { img: '/Diseños/watermarked_img_8175126653370964177.jpg', t: 'The Iris', d: 'Birchley Fold, Silsden', price: '$625.000' },
              { img: '/Diseños/portal-del-impenetrable.jpg', t: 'The Elliot', d: 'The Oaks, Skipton', price: '$390.000' },
              { img: '/Diseños/watermarked_img_9784656567511527941.jpg', t: 'The Hawcliffe', d: 'The Carriages, Oxenhope', price: '$380.000' },
            ].map((h) => (
              <figure key={h.t} className="verity__home">
                <div style={{ backgroundImage: `url(${h.img})` }} />
                <figcaption>
                  <h3>{h.t}</h3>
                  <p>{h.d}</p>
                  <strong>{h.price}</strong>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <figure className="verity__wide">
          <div style={{ backgroundImage: 'url(/Diseños/footer.jpg)' }} />
        </figure>

        <div className="verity__values">
          {[
            { t: 'Family built, with heart.', d: 'Cuidamos personas, equipos, clientes y comunidad.' },
            { t: 'Tomorrow in mind, today in focus.', d: 'Evolucionamos con propósito, mejorando lo que no funciona.' },
            { t: 'Inspired by tradition, defined by quality.', d: 'Del diseño a los materiales, orgullo de hacerlo bien.' },
          ].map((v) => (
            <div key={v.t} className="verity__value">
              <h3>{v.t}</h3>
              <p>{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      <nav className="prub-nav" aria-label="Navegación">
        <div className="prub-nav-inner">
          <span className="prub-kicker">Planta de pruebas</span>
          <div className="prub-nav-actions">
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema">
                {theme.isDark ? 'Modo claro' : 'Modo oscuro'}
              </button>
            )}
            <a className="btn-glass" href="/dashboard">
              Volver al panel
            </a>
          </div>
        </div>
      </nav>

      <section className="prub-hero">
        <Brand />
        <h1 className="prub-title">Dashboard prub</h1>
        <p className="prub-sub">
          Repeating Image Transition — 4 efectos Codrops: linear, rotación, arco sine y hard-light.
        </p>
      </section>

      <StickyHeroPreview />

      <HeroFadePreview />

      <section className="rip loading" ref={ripRef} aria-label="Repeating Image Transition">
        <header className="frame">
          <h1 className="frame__title">Repeating Image Transition</h1>
          <nav className="frame__links">
            <a className="line" href="https://tympanus.net/codrops/?p=92571">
              More info,
            </a>
            <a className="line" href="https://github.com/codrops/RepeatingImageTransition/">
              Code,
            </a>
            <a className="line" href="https://tympanus.net/codrops/demos/">
              All demos
            </a>
          </nav>
          <nav className="frame__tags">
            <a className="line" href="https://tympanus.net/codrops/demos/?tag=page-transition">
              page-transition,
            </a>
            <a className="line" href="https://tympanus.net/codrops/demos/?tag=repetition">
              repetition,
            </a>
            <a className="line" href="https://tympanus.net/codrops/demos/?tag=grid">
              grid
            </a>
          </nav>
        </header>

        {GALLERIES.map((gallery, gi) => (
          <div key={gallery.title} className="rip-gallery">
            <div className="heading">
              <h2 className="heading__title">{gallery.title}</h2>
              <span className="heading__meta">{gallery.meta}</span>
            </div>
            <div className="grid">
              {gallery.items.map((item, i) => {
                const src = IMAGES[(gi * 16 + i) % IMAGES.length]
                const capId = `rip-cap-${gallery.title}-${i}`
                return (
                  <figure
                    key={`${gallery.title}-${i}`}
                    className="grid__item"
                    role="img"
                    aria-labelledby={capId}
                    onClick={handleItemClick}
                    {...gallery.attrs}
                  >
                    <div className="grid__item-image" style={{ backgroundImage: `url(${src})` }} />
                    <figcaption className="grid__item-caption" id={capId}>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        ))}

        <figure className="panel" role="img" aria-labelledby="rip-panel-cap">
          <div className="panel__img" />
          <figcaption className="panel__content" id="rip-panel-cap">
            <h3 />
            <p />
            <button type="button" className="panel__close" aria-label="Close preview">
              Close
            </button>
          </figcaption>
        </figure>

        <footer className="frame frame--footer">
          <span>
            Made by{' '}
            <a href="https://codrops.com/" className="line">
              @codrops
            </a>
          </span>
          <span>
            <a href="https://tympanus.net/codrops/demos/" className="line">
              All demos
            </a>
          </span>
        </footer>
      </section>

      <section className="prub-main">
        <div className="prub-grid">
          <article className="prub-card">
            <h2>Botones</h2>
            <div className="prub-stack">
              <button className="btn btn-primary" type="button">
                Primario
              </button>
              <button className="btn btn-ghost" type="button">
                Ghost
              </button>
              <button className="btn-glass" type="button">
                Glass
              </button>
            </div>
          </article>

          <article className="prub-card">
            <h2>Chips / píldoras</h2>
            <div className="prub-row">
              <span className="prub-chip">Evento destacado</span>
              <span className="prub-chip">QR puerta</span>
              <span className="prub-chip prub-chip-accent">Activo</span>
            </div>
          </article>

          <article className="prub-card">
            <h2>Inputs</h2>
            <div className="prub-stack">
              <input className="prub-input" placeholder="Email" aria-label="Email" />
              <input className="prub-input" placeholder="Código de entrada" aria-label="Código de entrada" />
            </div>
          </article>

          <article className="prub-card">
            <h2>QR glow</h2>
            <div className="prub-row">
              <span className="qr-box glow prub-qr">
                <img src="/Diseños/app-login-timeqr.png" alt="Demo de QR con glow" />
              </span>
            </div>
          </article>

          <article className="prub-card prub-card-wide">
            <h2>Tipografía</h2>
            <p className="prub-h1x">H1 · Panel admin</p>
            <p className="prub-h2x">H2 · Eventos activos</p>
            <p className="prub-h3x">H3 · Entradas vendidas</p>
            <p className="prub-body">Cuerpo · Sencillo y rápido para validar entradas con QR en puerta.</p>
            <p className="prub-tag">Etiqueta · secret code</p>
          </article>

          <article className="prub-card prub-card-wide">
            <h2>Paleta · tokens</h2>
            <div className="prub-tokens">
              {TOKENS.map((token) => (
                <span key={token.name} className="prub-token">
                  <i className="prub-swatch" style={{ background: token.value }} />
                  {token.name}
                </span>
              ))}
            </div>
          </article>
        </div>
      </section>
    </main>
  )
}
