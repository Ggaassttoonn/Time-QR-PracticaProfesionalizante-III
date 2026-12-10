// =============================================================================
// ARCHIVO: frontend/src/utils/mapModalStore.js
// FUNCION: Store reactivo liviano (patron pub/sub) para abrir y cerrar MapModal
// con una direccion y etiqueta desde cualquier vista de la aplicacion.
// =============================================================================
let listeners = []
let state = { open: false, query: '', label: '' }

export function subscribeMapModal(fn) {
  listeners.push(fn)
  return () => {
    listeners = listeners.filter((l) => l !== fn)
  }
}

// query: direccion real para geocodificar (puede venir vacia si el
// organizador no la cargo). label: nombre del lugar, solo para mostrar.
export function openMapModal(query, label) {
  const direccion = String(query || '').trim()
  const etiqueta = String(label || '').trim() || direccion
  if (!direccion && !etiqueta) return
  state = { open: true, query: direccion, label: etiqueta }
  listeners.forEach((fn) => fn(state))
}

export function closeMapModal() {
  state = { open: false, query: '', label: '' }
  listeners.forEach((fn) => fn(state))
}

export function getMapModalState() {
  return state
}
