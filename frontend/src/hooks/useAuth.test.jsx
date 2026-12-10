// =============================================================================
// ARCHIVO: frontend/src/hooks/useAuth.test.jsx
// FUNCION: Pruebas unitarias del hook useAuth verificando validacion de campos,
// login exitoso, recordar correo en localStorage y cierre de sesion.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useAuth from './useAuth'
import * as client from '../api/client'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client')
  return {
    ...actual,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    fetchMe: vi.fn(),
    logoutBackend: vi.fn(),
  }
})

describe('hooks/useAuth', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('muestra error de validación si falta email o contraseña', async () => {
    const { result } = renderHook(() => useAuth())

    let logged
    await act(async () => {
      logged = await result.current.login('')
    })

    expect(logged).toBeNull()
    expect(result.current.formError).toBe('Completá email y contraseña')
    expect(client.login).not.toHaveBeenCalled()
  })

  it('inicia sesión correctamente, guarda la sesión y recuerda el email si remember está activo', async () => {
    const mockUser = { id: 'u1', email: 'ana@example.com', rol: 'organizer' }
    client.login.mockResolvedValue({ user: mockUser })

    const { result } = renderHook(() => useAuth())

    act(() => {
      result.current.setPassword('secreto123')
      result.current.setRemember(true)
    })

    let logged
    await act(async () => {
      logged = await result.current.login('  ana@example.com  ')
    })

    expect(client.login).toHaveBeenCalledWith('ana@example.com', 'secreto123')
    expect(logged).toEqual(mockUser)
    expect(result.current.user).toEqual(mockUser)
    expect(localStorage.getItem('timeqr_email')).toBe('ana@example.com')
    expect(client.readSession().user).toEqual(mockUser)
  })

  it('establece formError cuando loginBackend falla', async () => {
    client.login.mockRejectedValue(new Error('Credenciales invalidas'))

    const { result } = renderHook(() => useAuth())

    act(() => {
      result.current.setPassword('malapass')
    })

    let logged
    await act(async () => {
      logged = await result.current.login('ana@example.com')
    })

    expect(logged).toBeNull()
    expect(result.current.formError).toBe('Credenciales invalidas')
  })

  it('cierra sesión limpiando user y localStorage', async () => {
    client.logoutBackend.mockResolvedValue({ ok: true })
    client.saveSession({ id: 'u1', email: 'ana@example.com', rol: 'participant' })

    const { result } = renderHook(() => useAuth())
    expect(result.current.user).not.toBeNull()

    await act(async () => {
      await result.current.logout()
    })

    expect(client.logoutBackend).toHaveBeenCalled()
    expect(result.current.user).toBeNull()
    expect(client.readSession()).toBeNull()
  })
})
