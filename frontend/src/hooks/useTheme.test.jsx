// =============================================================================
// ARCHIVO: frontend/src/hooks/useTheme.test.jsx
// FUNCION: Pruebas unitarias del hook useTheme verificando tema oscuro inicial,
// lectura desde localStorage y alternancia dark/light en data-theme.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useTheme from './useTheme'

describe('hooks/useTheme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
    delete document.startViewTransition
    window.matchMedia = vi.fn().mockReturnValue({ matches: false })
  })

  it('inicia en dark por defecto y aplica data-theme en documentElement', () => {
    const { result } = renderHook(() => useTheme())

    expect(result.current.theme).toBe('dark')
    expect(result.current.isDark).toBe(true)
    expect(result.current.isLight).toBe(false)
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(localStorage.getItem('timeqr_theme')).toBe('dark')
  })

  it('respeta el tema guardado en localStorage', () => {
    localStorage.setItem('timeqr_theme', 'light')
    const { result } = renderHook(() => useTheme())

    expect(result.current.theme).toBe('light')
    expect(result.current.isLight).toBe(true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  it('alterna entre dark y light al llamar toggle()', () => {
    const { result } = renderHook(() => useTheme())

    act(() => {
      result.current.toggle()
    })

    expect(result.current.theme).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(localStorage.getItem('timeqr_theme')).toBe('light')

    act(() => {
      result.current.toggle()
    })

    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})
