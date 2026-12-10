// =============================================================================
// ARCHIVO: frontend/src/api/client.test.js
// FUNCION: Pruebas unitarias del cliente HTTP (api/client.js). Verifica manejo
// de sesion local, envio de peticiones, refresh ante 401 y evento de expiracion.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  saveSession,
  readSession,
  clearSession,
  apiRequest,
  AUTH_EXPIRED_EVENT,
} from './client'

describe('api/client', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('guarda, lee y limpia la sesión en localStorage', () => {
    expect(readSession()).toBeNull()

    saveSession({ id: 'u1', email: 'test@example.com', rol: 'participant' })
    const saved = readSession()
    expect(saved.user).toEqual({ id: 'u1', email: 'test@example.com', rol: 'participant' })
    expect(typeof saved.savedAt).toBe('number')

    clearSession()
    expect(readSession()).toBeNull()
  })

  it('envía Content-Type application/json por defecto y credenciales include', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await apiRequest('/time')
    expect(result).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/time',
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    )
  })

  it('no fija Content-Type cuando el body es FormData', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ imagen_url: '/uploads/test.png' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const formData = new FormData()
    formData.append('imagen', new Blob(['x'], { type: 'image/png' }), 'test.png')

    await apiRequest('/eventos/1/imagen', { method: 'POST', body: formData })
    const [, calledOpts] = fetchMock.mock.calls[0]
    expect(calledOpts.headers['Content-Type']).toBeUndefined()
  })

  it('lanza error con status y mensaje amigable en 502', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => null,
      }),
    )

    await expect(apiRequest('/eventos')).rejects.toMatchObject({
      status: 502,
      message: expect.stringContaining('502'),
    })
  })

  it('dispara AUTH_EXPIRED_EVENT y limpia sesión ante 401 con usuario local cuando falla el refresh', async () => {
    saveSession({ id: 'u1', email: 'a@b.com', rol: 'participant' })
    const listener = vi.fn()
    window.addEventListener(AUTH_EXPIRED_EVENT, listener)

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        // Primera llamada: 401 en /eventos
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: async () => ({ error: 'No autorizado' }),
        })
        // Refresh token: falla 401
        .mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: async () => ({ error: 'Refresh inválido' }),
        }),
    )

    await expect(apiRequest('/eventos')).rejects.toMatchObject({ status: 401 })
    expect(readSession()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_EXPIRED_EVENT, listener)
  })

  it('reintenta la petición cuando refreshAccessToken devuelve usuario', async () => {
    saveSession({ id: 'u1', email: 'a@b.com', rol: 'participant' })

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Token expirado' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ user: { id: 'u1', email: 'a@b.com', rol: 'participant' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ eventos: [{ id: 'e1' }] }),
      })
    vi.stubGlobal('fetch', fetchMock)

    const res = await apiRequest('/eventos')
    expect(res).toEqual({ eventos: [{ id: 'e1' }] })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
