// =============================================================================
// ARCHIVO: frontend/src/utils/maps.js
// FUNCION: Funciones auxiliares de geolocalizacion para construir enlaces de
// Google Maps desde un evento y convertir coordenadas GPS en direcciones.
// =============================================================================
export function googleMapsUrl(texto) {
  const query = String(texto || '').trim()
  if (!query) return ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function eventoMapsQuery(evento) {
  // El nombre del lugar (ej: "Pizzeria Don Pepe") es solo una etiqueta: no es
  // una ubicacion real y buscarlo tal cual puede matchear un local con el
  // mismo nombre en cualquier parte del mundo. Solo la direccion (calle,
  // altura, GPS) identifica el punto real, asi que si no hay direccion no
  // hay nada confiable para ubicar.
  return String(evento?.direccion || '').trim()
}

export function eventoMapsUrl(evento) {
  return googleMapsUrl(eventoMapsQuery(evento))
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Tu navegador no soporta geolocalización'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    })
  })
}

export async function reverseGeocode(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('No se pudo obtener la dirección')
  const data = await res.json()
  return data?.display_name || `${lat}, ${lon}`
}

export async function direccionDesdeCoords(lat, lon) {
  try {
    return await reverseGeocode(lat, lon)
  } catch {
    return `${lat}, ${lon}`
  }
}

export async function obtenerDireccionActual() {
  const pos = await getCurrentPosition()
  const { latitude, longitude } = pos.coords
  try {
    return await reverseGeocode(latitude, longitude)
  } catch {
    return `${latitude}, ${longitude}`
  }
}
