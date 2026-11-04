export function googleMapsUrl(texto) {
  const query = String(texto || '').trim()
  if (!query) return ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function eventoMapsUrl(evento) {
  const direccion = String(evento?.direccion || '').trim()
  const lugar = String(evento?.lugar || '').trim()
  // La direccion es la ubicacion real (GPS o escrita a mano); el nombre del
  // lugar es solo una etiqueta y puede coincidir con un pais/ciudad famosa,
  // asi que si hay direccion se usa solo esa para no desviar la busqueda.
  return googleMapsUrl(direccion || lugar)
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

async function reverseGeocode(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('No se pudo obtener la dirección')
  const data = await res.json()
  return data?.display_name || `${lat}, ${lon}`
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
