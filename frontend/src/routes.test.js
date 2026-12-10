// =============================================================================
// ARCHIVO: frontend/src/routes.test.js
// FUNCION: Pruebas unitarias del enrutador getRoute (routes.js) para rutas
// principales, parametros dinamicos de entrada/QR-login y resultados de pago.
// =============================================================================
import { describe, expect, it } from 'vitest'
import { getRoute } from './routes'

const UUID = '6a85dc1e-7a18-4750-ab11-2bc10e92f2cb'

describe('getRoute', () => {
  it.each([
    ['/dashboard', 'dashboard'],
    ['/catering', 'catering'],
    ['/billetera', 'billetera'],
    ['/entradas', 'billetera'],
    ['/estacionamientos', 'estacionamientos'],
    ['/calendario', 'calendario'],
    ['/usuarios', 'usuarios'],
    ['/', 'login'],
    ['/ruta-inexistente', 'login'],
  ])('%s resuelve a %s', (pathname, name) => {
    expect(getRoute(pathname, '').name).toBe(name)
  })

  it('/estacionamientos/<uuid> (QR de la playa) resuelve a la vista de estacionamientos', () => {
    expect(getRoute(`/estacionamientos/${UUID}`, '')).toEqual({ name: 'estacionamientos' })
    expect(getRoute(`/estacionamientos/${UUID}/`, '')).toEqual({ name: 'estacionamientos' })
  })

  it('/estacionamientos/<algo que no es uuid> no se reconoce', () => {
    expect(getRoute('/estacionamientos/abc', '').name).toBe('login')
  })

  it('entrada, checkout y qr-login conservan su extraccion de parametros', () => {
    expect(getRoute('/entrada/abc-123', '')).toEqual({ name: 'entrada', extra: 'abc-123' })
    expect(getRoute('/checkout/success', '')).toEqual({ name: 'checkout-result', extra: 'success' })
    expect(getRoute(`/qr-login/${UUID}`, '?token=t1')).toEqual({
      name: 'qr-login',
      extra: { id: UUID, token: 't1' },
    })
  })
})
