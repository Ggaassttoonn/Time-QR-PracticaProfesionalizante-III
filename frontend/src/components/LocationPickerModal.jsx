// =============================================================================
// ARCHIVO: frontend/src/components/LocationPickerModal.jsx
// FUNCION: Modal con mapa interactivo Leaflet para buscar o marcar con un pin
// la ubicacion exacta de un evento y obtener su direccion geocodificada.
// =============================================================================
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { geocodeDireccion } from '../api/client'
import { direccionDesdeCoords } from '../utils/maps'

const DEFAULT_CENTER = [-34.6037, -58.3816]

export default function LocationPickerModal({ open, initialQuery = '', onClose, onConfirm }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const [selected, setSelected] = useState(null) // { lat, lon }
  const [address, setAddress] = useState('')
  const [resolving, setResolving] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Al cerrar se reinicia la seleccion. Se hace durante el render (patron de React)
  // en lugar de en un efecto, para no renderizar en cascada.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (!open) {
      setSelected(null)
      setAddress('')
      setReady(false)
    }
  }

  useEffect(() => {
    if (!open) {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        markerRef.current = null
      }
      return
    }

    let cancelled = false
    const container = containerRef.current
    if (!container) return

    // Centro inicial: intenta geocodificar la direccion actual o usar geoloc.
    let center = DEFAULT_CENTER
    const init = async () => {
      try {
        if (initialQuery) {
          const { point } = await geocodeDireccion(initialQuery)
          if (point && !cancelled) center = [point.lat, point.lon]
        }
      } catch {
        // ignore
      }
      if (cancelled || !containerRef.current) return

      if (!navigator.geolocation || initialQuery) {
        // ya tenemos centro
      } else {
        try {
          const pos = await new Promise((resolve, reject) =>
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 }),
          )
          if (!cancelled) center = [pos.coords.latitude, pos.coords.longitude]
        } catch {
          // keep default
        }
      }

      if (cancelled || !containerRef.current) return

      const map = L.map(containerRef.current, {
        center,
        zoom: 15,
        scrollWheelZoom: true,
        dragging: true,
        tap: true,
        touchZoom: true,
      })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)

      map.on('click', (e) => {
        const { lat, lng } = e.latlng
        setSelected({ lat, lon: lng })
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng])
        } else {
          markerRef.current = L.marker([lat, lng]).addTo(map)
        }
      })

      mapRef.current = map
      setReady(true)
      window.setTimeout(() => map.invalidateSize(), 0)
    }

    init()

    return () => {
      cancelled = true
    }
  }, [open, initialQuery])

  useEffect(() => {
    if (!selected) return
    let cancelled = false
    const run = async () => {
      setResolving(true)
      try {
        const addr = await direccionDesdeCoords(selected.lat, selected.lon)
        if (!cancelled) setAddress(addr)
      } finally {
        if (!cancelled) setResolving(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [selected])

  if (!open) return null

  function handleConfirm() {
    if (!selected) return
    const value = address?.trim() ? address.trim() : `${selected.lat}, ${selected.lon}`
    onConfirm?.(value)
    onClose?.()
  }

  return (
    <div
      className="map-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Elegir ubicación en el mapa"
    >
      <div className="map-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720 }}>
        <div className="map-modal__header">
          <div className="map-modal__title-group">
            <button
              type="button"
              className="map-modal__back"
              onClick={onClose}
              aria-label="Cerrar"
              style={{ color: '#000', background: '#fff' }}
            >
              ←
            </button>
            <span className="map-modal__title">📍 Elegí la ubicación en el mapa</span>
          </div>
          <div className="map-modal__actions">
            <button type="button" className="map-modal__close" onClick={onClose} aria-label="Cerrar mapa">
              ✕
            </button>
          </div>
        </div>
        <div className="map-modal__frame-wrap" style={{ minHeight: 360 }}>
          <div ref={containerRef} className="map-modal__frame" style={{ height: 360 }} />
          {!ready && <div className="map-modal__status">Cargando mapa…</div>}
        </div>
        <div style={{ padding: '12px 16px', display: 'grid', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.8 }}>
            Hacé clic en el mapa para marcar el lugar del evento. Podés elegir cualquier punto, aunque no estés ahí.
          </p>
          {selected && (
            <p style={{ margin: 0, fontSize: 13 }}>
              <strong>Seleccionado:</strong>{' '}
              {resolving ? 'Buscando dirección…' : address || `${selected.lat}, ${selected.lon}`}
            </p>
          )}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancelar
            </button>
            <button type="button" className="confirm-btn" onClick={handleConfirm} disabled={!selected}>
              Usar esta ubicación
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
