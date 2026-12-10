// =============================================================================
// ARCHIVO: frontend/src/components/EntranceView.test.jsx
// FUNCION: Pruebas de componente para EntranceView verificando carga de entrada
// por token, exhibicion del QR y accion de validacion en puerta.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import EntranceView from './EntranceView'
import * as client from '../api/client'

vi.mock('../api/client', () => ({
  fetchEntradaByToken: vi.fn(),
  usarEntrada: vi.fn(),
  expirarEntrada: vi.fn(),
}))

vi.mock('../hooks/useEntradaQr', () => ({
  renderEntranceQr: vi.fn().mockResolvedValue({
    url: 'http://localhost/entrada/abc-123',
    qrDataUrl: 'data:image/png;base64,QR_ENTRADA',
  }),
}))

vi.mock('./Confetti', () => ({
  default: () => null,
}))

describe('components/EntranceView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra Entrada válida cuando el token es válido y oculta botón de expirar para participant', async () => {
    client.fetchEntradaByToken.mockResolvedValue({
      token: 'abc-123',
      status: 'valida',
      eventName: 'Recital Nocturno',
      eventLugar: 'Estadio Central',
    })

    render(
      <EntranceView
        token="abc-123"
        user={{ id: 'u1', rol: 'participant' }}
        onNavigate={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('Entrada válida')).toBeInTheDocument()
    })
    expect(screen.getByText('Recital Nocturno')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Marcar como usada' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Expirar / Anular entrada' })).not.toBeInTheDocument()
  })

  it('muestra Entrada inválida cuando el backend devuelve 404', async () => {
    const err = new Error('No encontrada')
    err.status = 404
    client.fetchEntradaByToken.mockRejectedValue(err)

    render(<EntranceView token="no-existe" user={null} onNavigate={vi.fn()} />)

    await waitFor(() => {
      expect(screen.getByText('Entrada inválida')).toBeInTheDocument()
    })
  })

  it('permite a staff validar una entrada y actualiza su estado a usada', async () => {
    client.fetchEntradaByToken.mockResolvedValue({
      token: 'abc-123',
      status: 'valida',
      eventName: 'Conferencia Tech',
    })
    client.usarEntrada.mockResolvedValue({
      token: 'abc-123',
      status: 'usada',
      eventName: 'Conferencia Tech',
    })

    render(
      <EntranceView
        token="abc-123"
        user={{ id: 's1', rol: 'staff' }}
        onNavigate={vi.fn()}
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Marcar como usada' })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como usada' }))

    await waitFor(() => {
      expect(client.usarEntrada).toHaveBeenCalledWith('abc-123')
      expect(screen.getByText('Esta entrada ya fue usada')).toBeInTheDocument()
    })
  })
})
