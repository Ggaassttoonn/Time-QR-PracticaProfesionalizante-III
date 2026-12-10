// =============================================================================
// ARCHIVO: frontend/src/components/Brand.test.jsx
// FUNCION: Pruebas de renderizado del componente Brand verificando el nombre
// TimeQr y la imagen del codigo QR generada asincronamente.
// =============================================================================
import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import Brand from './Brand'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,MOCKQR'),
  },
}))

describe('components/Brand', () => {
  it('muestra el nombre TimeQr y renderiza el código QR generado', async () => {
    render(<Brand />)

    expect(screen.getByText('TimeQr')).toBeInTheDocument()

    await waitFor(() => {
      const img = screen.getByAltText('Código QR')
      expect(img).toHaveAttribute('src', 'data:image/png;base64,MOCKQR')
    })
  })
})
