// =============================================================================
// ARCHIVO: frontend/src/hooks/useTheme.js
// FUNCION: Hook que administra el tema visual (dark / light) persistido en
// localStorage y aplica la animacion circular con View Transitions API al alternar.
// =============================================================================
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'timeqr_theme'

function getInitial() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light'
  }
  return 'dark'
}

export default function useTheme() {
  const [theme, setTheme] = useState(getInitial)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // ignore
    }
  }, [theme])

  function toggle(e) {
    const x = e?.clientX ?? window.innerWidth / 2
    const y = e?.clientY ?? window.innerHeight / 2
    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    const doToggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))

    // View Transitions API — circle flip slideshow (circular wipe desde el click)
    if (typeof document !== 'undefined' && document.startViewTransition) {
      try {
        const transition = document.startViewTransition(doToggle)
        transition.ready.then(() => {
          document.documentElement.animate(
            {
              clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
            },
            {
              duration: 700,
              easing: 'ease-in-out',
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        return
      } catch {
        // fallback si falla la animación
      }
    }

    doToggle()
  }

  return { theme, setTheme, toggle, isDark: theme === 'dark', isLight: theme === 'light' }
}
