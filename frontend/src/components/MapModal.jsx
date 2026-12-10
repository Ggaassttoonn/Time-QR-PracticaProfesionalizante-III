// =============================================================================
// ARCHIVO: frontend/src/components/MapModal.jsx
// FUNCION: Modal global suscripto a mapModalStore que geocodifica la direccion
// de un evento, la muestra en un mapa Leaflet y ofrece enlace a Google Maps.
// =============================================================================
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { subscribeMapModal, closeMapModal, getMapModalState } from '../utils/mapModalStore'
import { googleMapsUrl } from '../utils/maps'
import { geocodeDireccion } from '../api/client'

// Pin como SVG inline en vez de los PNG por defecto de Leaflet: el dibujo
// vive adentro del propio icono (fill/stroke en el SVG), asi que se ve
// siempre sin depender de que ningun CSS externo le gane por especificidad.
const PIN_SVG = `
  <svg width="30" height="42" viewBox="0 0 30 42" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 0C6.7 0 0 6.7 0 15c0 11.2 15 27 15 27s15-15.8 15-27C30 6.7 23.3 0 15 0z" fill="#ff4438" stroke="#ffffff" stroke-width="2"/>
    <circle cx="15" cy="15" r="5.5" fill="#ffffff"/>
  </svg>
`
const pinIcon = L.divIcon({
  className: 'map-modal-pin',
  html: PIN_SVG,
  iconSize: [30, 42],
  iconAnchor: [15, 42],
})

export default function MapModal() {
  const [state, setState] = useState(getMapModalState())
  const [status, setStatus] = useState('idle') // idle | loading | ready | error | no-address
  const [isDark, setIsDark] = useState(() => document.documentElement.getAttribute('data-theme') !== 'light')
  const containerRef = useRef(null)
  const mapRef = useRef(null)

  useEffect(() => subscribeMapModal(setState), [])

  useEffect(() => {
    const update = () => setIsDark(document.documentElement.getAttribute('data-theme') !== 'light')
    update()
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!state.open) return
    function onKey(e) {
      if (e.key === 'Escape') closeMapModal()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.open])

  // Ubica la direccion a traves de nuestro backend (evita el bloqueo CORS
  // que sufre Nominatim al llamarlo directo desde el navegador) y monta un
  // mapa Leaflet: zoom con la rueda del mouse y arrastre/pinch tactil
  // nativos, sin Ctrl ni teclado, igual en PC que en celular.
  useEffect(() => {
    if (!state.open) return
    if (!state.query) {
      return
    }
    let cancelled = false
    queueMicrotask(() => {
      if (!cancelled) setStatus('loading')
    })

    geocodeDireccion(state.query)
      .then(({ point }) => {
        if (cancelled || !containerRef.current) return
        if (!point) {
          setStatus('error')
          return
        }
        if (mapRef.current) {
          mapRef.current.remove()
          mapRef.current = null
        }
        const map = L.map(containerRef.current, {
          center: [point.lat, point.lon],
          zoom: 16,
          scrollWheelZoom: true,
          dragging: true,
          tap: true,
          touchZoom: true,
          doubleClickZoom: true,
        })
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          subdomains: 'abc',
          maxZoom: 19,
          errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        }).addTo(map)
        L.marker([point.lat, point.lon], { icon: pinIcon }).addTo(map)
        mapRef.current = map
        setStatus('ready')
        window.setTimeout(() => {
          map.invalidateSize()
          map.setView([point.lat, point.lon], 16)
        }, 0)
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [state.open, state.query])

  useEffect(() => {
    if (!state.open && mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
      setStatus('idle')
    }
  }, [state.open])

  if (!state.open) return null

  const externalQuery = state.query || state.label
  const displayStatus = state.query ? status : 'no-address'

  return (
    <div
      className="map-modal-overlay"
      onClick={closeMapModal}
      role="dialog"
      aria-modal="true"
      aria-label={`Mapa de ${state.label}`}
    >
      <div className="map-modal" onClick={(e) => e.stopPropagation()}>
        <div className="map-modal__header">
          <div className="map-modal__title-group">
            <button
              type="button"
              className="map-modal__back"
              onClick={closeMapModal}
              aria-label="Volver a la vista previa"
              title="Volver"
              style={{ color: isDark ? '#000' : '#fff', background: isDark ? '#fff' : '#000' }}
            >
              ←
            </button>
            <span className="map-modal__title">📍 {state.label}</span>
          </div>
          <div className="map-modal__actions">
            <a
              href={googleMapsUrl(externalQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="map-modal__external"
            >
              Abrir en Google Maps ↗
            </a>
            <button type="button" className="map-modal__close" onClick={closeMapModal} aria-label="Cerrar mapa">
              ✕
            </button>
          </div>
        </div>
        <div className="map-modal__frame-wrap">
          <div ref={containerRef} className="map-modal__frame" />
          {displayStatus === 'loading' && <div className="map-modal__status">Cargando mapa…</div>}
          {displayStatus === 'error' && (
            <div className="map-modal__status">No se pudo ubicar “{state.query}” en el mapa.</div>
          )}
          {displayStatus === 'no-address' && (
            <div className="map-modal__status">
              El organizador no cargó una dirección exacta para «{state.label}». Probá «Abrir en Google Maps» para
              buscarla por nombre.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
