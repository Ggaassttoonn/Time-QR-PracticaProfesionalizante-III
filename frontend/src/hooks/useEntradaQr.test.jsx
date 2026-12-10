// =============================================================================
// ARCHIVO: frontend/src/hooks/useEntradaQr.test.jsx
// FUNCION: Pruebas unitarias del hook useEntradaQr verificando que solo pida
// eventos cuando hay sesion activa y filtre los publicados.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import useEntradaQr from './useEntradaQr'
import * as client from '../api/client'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual('../api/client')
  return {
    ...actual,
    listEventos: vi.fn(),
  }
})

describe('useEntradaQr', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    client.listEventos.mockResolvedValue({
      eventos: [
        { id: 'a', estado: 'publicado', nombre: 'Rock' },
        { id: 'b', estado: 'borrador', nombre: 'Oculto' },
      ],
    })
  })

  it('sin sesion no pide eventos (evita el 401 en la pantalla de login)', async () => {
    const { result } = renderHook(() => useEntradaQr({ habilitado: false }))
    await new Promise((r) => setTimeout(r, 20))
    expect(client.listEventos).not.toHaveBeenCalled()
    expect(result.current.eventos).toEqual([])
  })

  it('con sesion carga solo los eventos publicados', async () => {
    const { result } = renderHook(() => useEntradaQr({ habilitado: true }))
    await waitFor(() => expect(result.current.eventos).toHaveLength(1))
    expect(result.current.eventos[0].id).toBe('a')
    expect(result.current.selectedEventoId).toBe('a')
  })

  it('por defecto (sin argumento) se comporta como habilitado', async () => {
    const { result } = renderHook(() => useEntradaQr())
    await waitFor(() => expect(result.current.eventos).toHaveLength(1))
  })
})
