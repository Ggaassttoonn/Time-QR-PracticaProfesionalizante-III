// =============================================================================
// ARCHIVO: frontend/src/components/CheckoutResultView.test.jsx
// FUNCION: Pruebas de componente para la pantalla de retorno de pago
// (CheckoutResultView) ante estados aprobados, pendientes o sin pagoId.
// =============================================================================
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import CheckoutResultView from './CheckoutResultView'
import * as client from '../api/client'

vi.mock('../api/client', () => ({
  obtenerPago: vi.fn(),
}))

vi.mock('../hooks/useEntradaQr', () => ({
  renderEntranceQr: vi.fn().mockResolvedValue({
    url: 'http://localhost/entrada/tok-123',
    qrDataUrl: 'data:image/png;base64,QR123',
  }),
}))

describe('components/CheckoutResultView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.history.pushState(null, '', '/checkout/success')
  })

  it('muestra aviso y botón a Mis Tickets cuando falta pagoId en la URL', () => {
    const onNavigate = vi.fn()
    render(<CheckoutResultView status="success" onNavigate={onNavigate} />)

    expect(screen.getByText('Pago recibido')).toBeInTheDocument()
    expect(screen.getByText(/No encontramos la referencia del pago/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ir a Mis Tickets' }))
    expect(onNavigate).toHaveBeenCalledWith('/billetera')
  })

  it('consulta el pago y muestra QR de entrada cuando está aprobado', async () => {
    window.history.pushState(null, '', '/checkout/success?pagoId=pago-1')
    client.obtenerPago.mockResolvedValue({
      pago: { id: 'pago-1', estado: 'aprobado' },
      entrada: { token: 'tok-123' },
    })

    const onNavigate = vi.fn()
    render(<CheckoutResultView status="success" onNavigate={onNavigate} />)

    await waitFor(() => {
      expect(screen.getByText('★ Pago aprobado ★')).toBeInTheDocument()
    })

    const qrImg = screen.getByAltText('Código QR de la entrada')
    expect(qrImg).toHaveAttribute('src', 'data:image/png;base64,QR123')

    fireEvent.click(screen.getByRole('button', { name: 'Ver mi entrada' }))
    expect(onNavigate).toHaveBeenCalledWith('/entrada/tok-123')
  })

  it('muestra el error cuando obtenerPago falla', async () => {
    window.history.pushState(null, '', '/checkout/failure?pagoId=pago-2')
    client.obtenerPago.mockRejectedValue(new Error('Pago no encontrado'))

    render(<CheckoutResultView status="failure" onNavigate={vi.fn()} />)

    await waitFor(() => {
      expect(screen.getByText('No pudimos verificar el pago')).toBeInTheDocument()
      expect(screen.getByText('Pago no encontrado')).toBeInTheDocument()
    })
  })
})
