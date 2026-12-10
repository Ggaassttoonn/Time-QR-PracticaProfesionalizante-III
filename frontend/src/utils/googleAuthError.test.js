import { describe, expect, it } from 'vitest'
import { googleErrorMessage } from './googleAuthError'

describe('googleErrorMessage', () => {
  it('no muestra mensaje cuando el usuario cierra el popup', () => {
    expect(googleErrorMessage('popup_closed_by_user')).toBe('')
    expect(googleErrorMessage('popup_closed')).toBe('')
  })

  it('explica que el popup fue bloqueado por el navegador', () => {
    expect(googleErrorMessage('popup_failed_to_open')).toContain('ventanas emergentes')
  })

  it('indica revisar los origenes autorizados en Google Cloud Console', () => {
    expect(googleErrorMessage('origin_mismatch')).toContain('Orígenes autorizados')
  })

  it('incluye el codigo desconocido y el detalle para poder diagnosticar', () => {
    expect(googleErrorMessage('unknown', 'Failed to open popup')).toBe(
      'No se pudo completar el inicio de sesión con Google (unknown: Failed to open popup).',
    )
  })

  it('devuelve un mensaje generico si no hay codigo', () => {
    expect(googleErrorMessage()).toBe(
      'No se pudo completar el inicio de sesión con Google.',
    )
  })
})
