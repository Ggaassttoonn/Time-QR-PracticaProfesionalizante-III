import { useState } from 'react'
import { updateEvento, uploadEventoImagen, uploadEventoTicketImagen } from '../api/client'

export default function EditEventoModal({ evento, onClose, onSaved }) {
  const [form, setForm] = useState({
    nombre: evento?.nombre || '',
    lugar: evento?.lugar || '',
    fecha_hora: evento?.fecha_hora ? new Date(evento.fecha_hora).toISOString().slice(0, 16) : '',
    aforo: evento?.aforo || '',
    descripcion: evento?.descripcion || '',
    precio: evento?.precio != null ? String(evento.precio) : '',
  })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(evento?.imagen_url || '')
  const [ticketFile, setTicketFile] = useState(null)
  const [ticketPreview, setTicketPreview] = useState(evento?.ticket_imagen_url || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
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
        lugar: form.lugar.trim(),
        fecha_hora: form.fecha_hora ? new Date(form.fecha_hora).toISOString() : undefined,
        aforo: form.aforo ? Number(form.aforo) : undefined,
        descripcion: form.descripcion.trim() || null,
        precio: form.precio !== '' ? Number(form.precio) : 0,
      })
      if (file) {
        try {
          await uploadEventoImagen(evento.id, file)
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
          <img className="event-edit-modal__preview" src={preview} alt={evento?.nombre} />
        ) : (
          <div className="event-edit-modal__preview event-edit-modal__preview--empty">Sin imagen</div>
        )}

        <label className="event-form-label">
          Nombre *
          <input className="event-form-input" value={form.nombre} onChange={setField('nombre')} maxLength={160} />
        </label>
        <label className="event-form-label">
          Lugar *
          <input className="event-form-input" value={form.lugar} onChange={setField('lugar')} maxLength={200} />
        </label>
        <label className="event-form-label">
          Fecha y hora
          <input className="event-form-input" type="datetime-local" value={form.fecha_hora} onChange={setField('fecha_hora')} />
        </label>
        <label className="event-form-label">
          Aforo
          <input className="event-form-input" type="number" min="1" value={form.aforo} onChange={setField('aforo')} />
        </label>
        <label className="event-form-label">
          Precio de la entrada (ARS)
          <input className="event-form-input" type="number" min="0" step="0.01" placeholder="0 = evento gratuito" value={form.precio} onChange={setField('precio')} />
        </label>
        <label className="event-form-label">
          Descripcion
          <textarea className="event-form-input" value={form.descripcion} onChange={setField('descripcion')} rows={3} />
        </label>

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