import { useState } from 'react'
import { updateEvento, uploadEventoImagen, uploadEventoTicketImagen } from '../api/client'
import { frameImageFile } from '../utils/frameImage'
import { obtenerDireccionActual } from '../utils/maps'

export default function EditEventoModal({ evento, user, onClose, onSaved }) {
  const isAdmin = user?.rol === 'admin'
  const [form, setForm] = useState({
    nombre: evento?.nombre || '',
    direccion: evento?.direccion || '',
    lugar: evento?.lugar || '',
    fecha_hora: evento?.fecha_hora ? new Date(evento.fecha_hora).toISOString().slice(0, 16) : '',
    entradas_disponibles: evento?.entradas_disponibles || evento?.aforo || '',
    descripcion: evento?.descripcion || '',
    precio: evento?.precio != null ? String(evento.precio) : '',
    tiene_catering: Boolean(evento?.tiene_catering),
    tiene_estacionamiento: Boolean(evento?.tiene_estacionamiento),
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(evento?.imagen_url || '')
  const [ticketFile, setTicketFile] = useState(null)
  const [ticketPreview, setTicketPreview] = useState(evento?.ticket_imagen_url || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [ox, setOx] = useState(0)
  const [oy, setOy] = useState(0)
  const [locating, setLocating] = useState(false)

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  }

  function setCheckboxField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.checked }))
  }

  async function handleUseCurrentLocation() {
    setLocating(true)
    setError('')
    try {
      const direccion = await obtenerDireccionActual()
      setForm((prev) => ({ ...prev, direccion }))
    } catch (err) {
      if (err?.code === 1) setError('Permiso de ubicación denegado. Habilitalo en el navegador para usar esta función.')
      else if (err?.code === 3) setError('No se pudo obtener la ubicación a tiempo. Probá de nuevo.')
      else setError(err.message || 'No se pudo obtener la ubicación actual')
    } finally {
      setLocating(false)
    }
  }

  function onFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Solo se permiten imagenes')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setZoom(1); setOx(0); setOy(0)
    setError('')
  }

  function onTicketFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Solo se permiten imagenes')
      return
    }
    setTicketFile(f)
    setTicketPreview(URL.createObjectURL(f))
    setError('')
  }

  async function handleSave() {
    if (!form.nombre.trim() || !form.lugar.trim()) {
      setError('Completa nombre y lugar')
      return
    }
    setBusy(true)
    setError('')
    try {
      await updateEvento(evento.id, {
        nombre: form.nombre.trim(),
        direccion: form.direccion.trim() || null,
        lugar: form.lugar.trim(),
        fecha_hora: form.fecha_hora ? new Date(form.fecha_hora).toISOString() : undefined,
        entradas_disponibles: form.entradas_disponibles ? Number(form.entradas_disponibles) : undefined,
        descripcion: form.descripcion.trim() || null,
        precio: form.precio !== '' ? Number(form.precio) : 0,
        ...(isAdmin
          ? {
              tiene_catering: form.tiene_catering,
              tiene_estacionamiento: form.tiene_estacionamiento,
            }
          : {}),
      })
      if (file) {
        try {
          const framed = await frameImageFile(file, zoom, ox, oy)
          await uploadEventoImagen(evento.id, framed)
        } catch {
          setError('Datos guardados, pero la imagen no se pudo subir')
          setBusy(false)
          onSaved()
          return
        }
      }
      if (ticketFile) {
        try {
          await uploadEventoTicketImagen(evento.id, ticketFile)
        } catch {
          setError('Datos guardados, pero la imagen del ticket no se pudo subir')
          setBusy(false)
          onSaved()
          return
        }
      }
      onSaved()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el evento')
      setBusy(false)
    }
  }

  return (
    <div className="event-edit-modal" role="dialog" aria-modal="true" aria-label={`Editar evento ${evento?.nombre}`}>
      <div className="event-edit-modal__card">
        <button type="button" className="event-edit-modal__close" onClick={onClose} aria-label="Cerrar">X</button>
        <h3 className="event-edit-modal__title">Editar evento</h3>
        <p className="event-edit-modal__name">{evento?.nombre}</p>

        {preview ? (
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, marginBottom: '1rem' }}>
            <img className="event-edit-modal__preview" src={preview} alt={evento?.nombre} style={{ transform: `translate(${ox}%, ${oy}%) scale(${zoom})`, transformOrigin: 'center', transition: 'transform 120ms ease', objectFit: 'contain' }} />
          </div>
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
        )}
        {file && (
          <div style={{ display: 'grid', gap: 8, marginBottom: '1rem' }}>
            <label style={{ fontSize: 12 }}>Zoom
              <input type="range" min="0.5" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Horizontal
              <input type="range" min="-30" max="30" step="1" value={ox} onChange={(e) => setOx(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
            <label style={{ fontSize: 12 }}>Vertical
              <input type="range" min="-30" max="30" step="1" value={oy} onChange={(e) => setOy(Number(e.target.value))} style={{ width: '100%' }} />
            </label>
          </div>
        )}

        <label className="event-form-label">
          Nombre *
          <input className="event-form-input" value={form.nombre} onChange={setField('nombre')} maxLength={160} />
        </label>
        <label className="event-form-label">
          Ubicación (dirección para Google Maps)
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="event-form-input"
              value={form.direccion}
              onChange={setField('direccion')}
              maxLength={300}
              placeholder="Ej: Av. Corrientes 1234, Buenos Aires"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="btn-glass"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
            >
              {locating ? 'Buscando…' : '📍 Usar mi ubicación'}
            </button>
          </div>
        </label>
        <label className="event-form-label">
          Nombre del lugar *
          <input className="event-form-input" value={form.lugar} onChange={setField('lugar')} maxLength={200} placeholder="Ej: Estadio Monumental" />
          <small style={{ display: 'block', opacity: 0.6, marginTop: 4, fontWeight: 400 }}>
            Es solo una etiqueta (no se usa para el mapa): cargá la dirección arriba para que el mapa ubique el evento.
          </small>
        </label>
        <label className="event-form-label">
          Fecha y hora
          <input className="event-form-input" type="datetime-local" value={form.fecha_hora} onChange={setField('fecha_hora')} />
        </label>
        <label className="event-form-label">
          Entradas disponibles
          <input className="event-form-input" type="number" min="1" value={form.entradas_disponibles} onChange={setField('entradas_disponibles')} />
        </label>
        <label className="event-form-label">
          Precio de la entrada (ARS)
          <input className="event-form-input" type="number" min="0" step="0.01" placeholder="0 = evento gratuito" value={form.precio} onChange={setField('precio')} />
        </label>
        <label className="event-form-label">
          Descripcion
          <textarea className="event-form-input" value={form.descripcion} onChange={setField('descripcion')} rows={3} />
        </label>

        {isAdmin ? (
          <div style={{ display: 'grid', gap: 6, margin: '0.5rem 0 1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.tiene_catering} onChange={setCheckboxField('tiene_catering')} />
              Habilitar catering para este evento
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <input type="checkbox" checked={form.tiene_estacionamiento} onChange={setCheckboxField('tiene_estacionamiento')} />
              Habilitar estacionamiento para este evento
            </label>
          </div>
        ) : (
          <p style={{ fontSize: 12, color: 'var(--text-soft)', margin: '0.25rem 0 1rem' }}>
            Catering: {form.tiene_catering ? 'habilitado' : 'no habilitado'} · Estacionamiento: {form.tiene_estacionamiento ? 'habilitado' : 'no habilitado'} (solo un admin puede cambiarlo)
          </p>
        )}

        <label className="event-edit-modal__file-label">
          Imagen portada
          <input className="event-edit-modal__file" type="file" accept="image/*" onChange={onFileSelected} />
        </label>

        {ticketPreview ? (
          <img className="event-edit-modal__preview" src={ticketPreview} alt="Ticket" />
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen de ticket</div>
        )}
        <label className="event-edit-modal__file-label">
          Imagen del ticket (azul)
          <input className="event-edit-modal__file" type="file" accept="image/*" onChange={onTicketFileSelected} />
        </label>
        {error && <p className="event-edit-modal__error">{error}</p>}
        <div className="event-edit-modal__actions">
          <button type="button" className="confirm-btn" onClick={handleSave} disabled={busy}>
            {busy ? 'Guardando...' : 'Guardar'}
          </button>
          <button type="button" className="cancel-btn" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  )
}
