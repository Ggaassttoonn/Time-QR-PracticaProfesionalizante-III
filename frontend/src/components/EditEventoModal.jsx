// =============================================================================
// ARCHIVO: frontend/src/components/EditEventoModal.jsx
// FUNCION: Modal de edicion de un evento existente (nombre, fecha, lugar, mapa,
// cupo, precio, activacion de catering/estacionamiento e imagen o video).
// =============================================================================
import { useState } from 'react'
import { updateEvento, uploadEventoImagen } from '../api/client'
import { frameImageFile } from '../utils/frameImage'
import { isVideoUrl, isGifUrl, isVideoFile, isGifFile } from '../utils/media'
import MediaRenderer from './MediaRenderer'
import LocationPickerModal from './LocationPickerModal'

export default function EditEventoModal({ evento, user, onClose, onSaved }) {
  const isAdmin = user?.rol === 'admin'
  const canManageServicios = isAdmin || user?.rol === 'organizer'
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
    imagen_url: evento?.imagen_url || '',
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(evento?.imagen_url || '')
  const [isVideo, setIsVideo] = useState(Boolean(evento?.imagen_url && isVideoUrl(evento.imagen_url)))
  const [isGif, setIsGif] = useState(Boolean(evento?.imagen_url && isGifUrl(evento.imagen_url)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [ox, setOx] = useState(0)
  const [oy, setOy] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  }

  function setCheckboxField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.checked }))
  }

  function onFileSelected(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const isVid = isVideoFile(f)
    const isG = isGifFile(f)
    const isImg = f.type.startsWith('image/')
    if (!isImg && !isVid) {
      setError('Solo se permiten imágenes, GIF o videos (MP4, WEBM, MOV, etc.)')
      return
    }
    if (f.size > 50 * 1024 * 1024) {
      setError('El archivo no puede superar los 50 MB')
      return
    }
    setFile(f)
    setIsVideo(isVid)
    setIsGif(isG)
    setPreview(URL.createObjectURL(f))
    setZoom(1); setOx(0); setOy(0)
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
        imagen_url: !file ? (form.imagen_url.trim() || null) : undefined,
        ...(canManageServicios
          ? {
              tiene_catering: form.tiene_catering,
              tiene_estacionamiento: form.tiene_estacionamiento,
            }
          : {}),
      })
      if (file) {
        try {
          let mediaToSend = file
          if (!isVideo && !isGif && (zoom !== 1 || ox !== 0 || oy !== 0)) {
            try {
              mediaToSend = await frameImageFile(file, zoom, ox, oy)
            } catch {
              mediaToSend = file
            }
          }
          await uploadEventoImagen(evento.id, mediaToSend)
        } catch {
          setError('Datos guardados, pero el archivo multimedia no se pudo subir')
          setBusy(false)
          onSaved()
          return
        }
      }
      if (!evento?.tiene_catering && form.tiene_catering) {
        window.location.assign(`/catering?evento=${encodeURIComponent(evento.id)}&volver=1`)
        return
      }
      if (!evento?.tiene_estacionamiento && form.tiene_estacionamiento) {
        window.location.assign(`/estacionamientos?evento=${encodeURIComponent(evento.id)}&volver=1`)
        return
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
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, marginBottom: '1rem', background: '#000', maxHeight: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MediaRenderer
              src={preview}
              alt={evento?.nombre}
              controls={true}
              autoPlay={true}
              loop={true}
              muted={true}
              style={{ maxHeight: 240, objectFit: 'contain' }}
            />
          </div>
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen, GIF o video</div>
        )}
        {file && !isVideo && !isGif && (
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
          Nombre del lugar *
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="event-form-input"
              value={form.lugar}
              onChange={setField('lugar')}
              maxLength={200}
              placeholder="Ej: Estadio Monumental"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="btn-glass"
              onClick={() => setPickerOpen(true)}
              style={{ whiteSpace: 'nowrap', padding: '0 12px' }}
            >
              🗺️ Elegir en el mapa
            </button>
          </div>
          <small style={{ display: 'block', opacity: 0.6, marginTop: 4, fontWeight: 400 }}>
            El mapa define la ubicación real; este nombre es la etiqueta que verán los asistentes.
          </small>
        </label>

        <label className="event-form-label">
          Fecha y hora
          <input className="event-form-input" type="datetime-local" value={form.fecha_hora} onChange={setField('fecha_hora')} />
        </label>
        <label className="event-form-label">
          Entradas disponibles
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn-glass" onClick={() => setForm((p) => ({ ...p, entradas_disponibles: Math.max(1, Number(p.entradas_disponibles || 0) - 1) }))} style={{ padding: '0 12px' }}>−</button>
            <input className="event-form-input" type="number" min="1" value={form.entradas_disponibles} onChange={setField('entradas_disponibles')} style={{ flex: 1 }} />
            <button type="button" className="btn-glass" onClick={() => setForm((p) => ({ ...p, entradas_disponibles: Number(p.entradas_disponibles || 0) + 1 }))} style={{ padding: '0 12px' }}>+</button>
          </div>
        </label>
        <label className="event-form-label">
          Precio de la entrada (ARS)
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button type="button" className="btn-glass" onClick={() => setForm((p) => ({ ...p, precio: Math.max(0, Number(p.precio || 0) - 1).toFixed(2) }))} style={{ padding: '0 12px' }}>−</button>
            <input className="event-form-input" type="number" min="0" step="0.01" placeholder="0 = evento gratuito" value={form.precio} onChange={setField('precio')} style={{ flex: 1 }} />
            <button type="button" className="btn-glass" onClick={() => setForm((p) => ({ ...p, precio: (Number(p.precio || 0) + 1).toFixed(2) }))} style={{ padding: '0 12px' }}>+</button>
          </div>
        </label>
        <label className="event-form-label">
          Descripcion
          <textarea className="event-form-input" value={form.descripcion} onChange={setField('descripcion')} rows={3} />
        </label>

        {canManageServicios ? (
          <div style={{ display: 'grid', gap: 10, margin: '0.75rem 0 1.25rem', padding: '12px 14px', background: '#1a1a1c', border: '2px solid #3a3a3f', borderRadius: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, fontWeight: 700, color: '#fff' }}>
              <input type="checkbox" checked={form.tiene_catering} onChange={setCheckboxField('tiene_catering')} style={{ width: 20, height: 20 }} />
              Habilitar catering para este evento
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, fontWeight: 700, color: '#fff' }}>
              <input type="checkbox" checked={form.tiene_estacionamiento} onChange={setCheckboxField('tiene_estacionamiento')} style={{ width: 20, height: 20 }} />
              Habilitar estacionamiento para este evento
            </label>
          </div>
        ) : (
          <p style={{ fontSize: 12, color: 'var(--text-soft)', margin: '0.25rem 0 1rem' }}>
            Catering: {form.tiene_catering ? 'habilitado' : 'no habilitado'} · Estacionamiento: {form.tiene_estacionamiento ? 'habilitado' : 'no habilitado'} (solo un admin puede cambiarlo)
          </p>
        )}

        <label className="event-form-label">
          Enlace de Video, GIF o Foto (URL)
          <input
            className="event-form-input"
            type="url"
            value={form.imagen_url || ''}
            onChange={(e) => {
              const val = e.target.value
              setForm((prev) => ({ ...prev, imagen_url: val }))
              if (!file) {
                setPreview(val.trim())
                setIsVideo(isVideoUrl(val.trim()))
                setIsGif(isGifUrl(val.trim()))
              }
            }}
            placeholder="Pegá un enlace (ej: https://.../video.mp4, YouTube o GIF)"
          />
          <small style={{ display: 'block', opacity: 0.65, marginTop: 4, fontWeight: 400 }}>
            Podés pegar un enlace directo a un video (MP4/WebM), YouTube, GIF o imagen.
          </small>
        </label>

        <div style={{ textAlign: 'center', margin: '8px 0', fontSize: 12, opacity: 0.6 }}>
          — O podés subir un archivo desde tu dispositivo —
        </div>

        <label className="event-edit-modal__file-label">
          Subir archivo (Foto, GIF o Video)
          <input
            className="event-edit-modal__file"
            type="file"
            accept="image/*,video/*,.gif,.mp4,.webm,.ogg,.mov"
            onChange={onFileSelected}
          />
        </label>
        {file && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px', background: 'rgba(255,255,255,0.06)', borderRadius: 8, marginBottom: 12, fontSize: 12 }}>
            <span>Archivo: <strong>{file.name}</strong></span>
            <button
              type="button"
              onClick={() => {
                setFile(null)
                setPreview(form.imagen_url?.trim() || '')
                setIsVideo(isVideoUrl(form.imagen_url?.trim() || ''))
                setIsGif(isGifUrl(form.imagen_url?.trim() || ''))
              }}
              style={{ background: 'none', border: 'none', color: '#ff6b6b', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
            >
              ✕ Quitar archivo
            </button>
          </div>
        )}


        {error && <p className="event-edit-modal__error">{error}</p>}
        <div className="event-edit-modal__actions">
          <button type="button" className="confirm-btn" onClick={handleSave} disabled={busy}>
            {busy ? 'Guardando...' : 'Guardar'}
          </button>
          <button type="button" className="cancel-btn" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    <LocationPickerModal
      open={pickerOpen}
      initialQuery={form.direccion}
      onClose={() => setPickerOpen(false)}
      onConfirm={(value) => setForm((prev) => ({ ...prev, direccion: value }))}
    />
    </div>
  )
}
