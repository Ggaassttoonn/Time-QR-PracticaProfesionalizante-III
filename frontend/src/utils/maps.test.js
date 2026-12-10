// =============================================================================
// ARCHIVO: frontend/src/utils/maps.test.js
// FUNCION: Pruebas unitarias de las utilidades de mapas (googleMapsUrl,
// eventoMapsQuery y eventoMapsUrl) ante direcciones validas o vacias.
// =============================================================================
import { describe, it, expect } from 'vitest'
import { googleMapsUrl, eventoMapsQuery, eventoMapsUrl } from './maps'

describe('utils/maps', () => {
  it('genera URL de Google Maps escapando la consulta', () => {
    expect(googleMapsUrl('Av. Corrientes 1234, Buenos Aires')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Av.%20Corrientes%201234%2C%20Buenos%20Aires',
    )
  })

  it('devuelve cadena vacía si el texto está vacío o solo tiene espacios', () => {
    expect(googleMapsUrl('')).toBe('')
    expect(googleMapsUrl('   ')).toBe('')
    expect(googleMapsUrl(null)).toBe('')
  })

  it('eventoMapsQuery usa solo direccion e ignora lugar', () => {
    expect(
      eventoMapsQuery({ lugar: 'Estadio Central', direccion: '  Calle Falsa 123  ' }),
    ).toBe('Calle Falsa 123')
    expect(eventoMapsQuery({ lugar: 'Estadio Central' })).toBe('')
    expect(eventoMapsQuery(null)).toBe('')
  })

  it('eventoMapsUrl construye el enlace completo cuando hay direccion', () => {
    expect(eventoMapsUrl({ direccion: 'Mitre 500' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Mitre%20500',
    )
    expect(eventoMapsUrl({ lugar: 'Salón VIP' })).toBe('')
  })
})
