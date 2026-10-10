import { useCallback, useEffect, useState } from 'react'
import AdminNav from './AdminNav'
import {
  fetchEvento,
  listCateringByEvento,
  createCatering,
  updateCatering,
  deleteCatering,
} from '../api/client'
import './styles/dashboard.css'
import './styles/god.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Entradas', href: '/entradas', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const CATEGORIAS = ['Entradas', 'Platos', 'Bebidas', 'Postres', 'Transporte', 'Otro']

const formatPrecio = (precio) =>
  `$ ${Number(precio ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

const formatFecha = (fecha) =>
  new Date(fecha).toLocaleString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

const EMPTY_FORM = { categoria: 'Platos', nombre: '', descripcion: '', precio: '' }

function CateringForm({ onSubmit, onCancel, saving, error }) {
  const [form, setForm] = useState(EMPTY_FORM)

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    onSubmit({
      categoria: form.categoria,
      nombre: form.nombre,
      descripcion: form.descripcion || undefined,
      precio: Number(form.precio),
    })
  }

  return (
    <form className="catering-form" onSubmit={handleSubmit}>
      <label className="event-form-label">
        Categoria
        <select className="event-form-input" value={form.categoria} onChange={update('categoria')}>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="event-form-label">
        Nombre
        <input
          className="event-form-input"
          value={form.nombre}
          onChange={update('nombre')}
          placeholder="Milanesas con pure"
          required
          maxLength={160}
        />
      </label>
      <label className="event-form-label">
        Descripcion
        <input
          className="event-form-input"
          value={form.descripcion}
          onChange={update('descripcion')}
          placeholder="Opcional"
          maxLength={400}
        />
      </label>
      <label className="event-form-label">
        Precio por persona
        <input
          className="event-form-input"
          type="number"
          min="0"
          step="0.01"
          value={form.precio}
          onChange={update('precio')}
          placeholder="4500"
          required
        />
      </label>
      {error && <p className="event-edit-modal__error">{error}</p>}
      <div className="event-edit-modal__actions">
        <button type="button" className="cancel-btn" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="confirm-btn" disabled={saving}>
          {saving ? 'Guardando…' : 'Agregar'}
        </button>
      </div>
    </form>
  )
}

export default function EventoDetailView({
  eventoId,
  user,
  onLogout,
  theme,
  onOpenPalette,
  onNavigate,
}) {
  const [evento, setEvento] = useState(null)
  const [catering, setCatering] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionId, setActionId] = useState(null)

  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const canManage = Boolean(user) && Boolean(evento) && (user.rol === 'admin' || user.id === evento.organizador_id)

  const load = useCallback(async () => {
    setError('')
    try {
      const [ev, cat] = await Promise.all([fetchEvento(eventoId), listCateringByEvento(eventoId)])
      setEvento(ev.evento)
      setCatering(cat.catering)
    } catch (err) {
      setError(err.message || 'No se pudo cargar el evento')
    } finally {
      setLoading(false)
    }
  }, [eventoId])

  useEffect(() => {
    // Carga inicial de datos desde la API: setState ocurre tras el await,
    // por lo que no hay render en cascada sincronico.
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  async function handleCreate(payload) {
    setSaving(true)
    setFormError('')
    try {
      const res = await createCatering(eventoId, payload)
      setCatering((items) => [...items, res.catering])
      setFormOpen(false)
    } catch (err) {
      setFormError(err.message || 'No se pudo agregar el item')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(item) {
    setActionId(item.id)
    try {
      const res = await updateCatering(item.id, { activo: !item.activo })
      setCatering((items) => items.map((it) => (it.id === item.id ? res.catering : it)))
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el item')
    } finally {
      setActionId(null)
    }
  }

  async function handleDelete(item) {
    setActionId(item.id)
    try {
      await deleteCatering(item.id)
      setCatering((items) => items.filter((it) => it.id !== item.id))
    } catch (err) {
      setError(err.message || 'No se pudo borrar el item')
    } finally {
      setActionId(null)
    }
  }

  const totalEstimado = catering
    .filter((item) => item.activo)
    .reduce((acc, item) => acc + Number(item.precio ?? 0), 0)

  return (
    <main className="dash-wrap">
      <div className="dash-bg" aria-hidden="true">
        <span className="rondel rondel-1" />
        <span className="rondel rondel-2" />
        <span className="rondel rondel-3" />
      </div>

      <AdminNav
        items={navItems}
        onNavigate={onNavigate}
        actions={
          <>
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button">
                {theme.isDark ? '☀️ Claro' : '🌙 Oscuro'}
              </button>
            )}
            <button className="kbd-hint kbd-hint--inline" onClick={onOpenPalette} aria-label="Abrir paleta de comandos Ctrl+K" type="button">
              <span>⌘</span> <kbd>Ctrl+K</kbd>
            </button>
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </>
        }
      />

      <section className="evento-detail" aria-label="Detalle del evento">
        <button
          type="button"
          className="evento-detail__back"
          onClick={() => {
            onNavigate?.('/dashboard')
            window.setTimeout(() => {
              document.querySelector('#eventos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }, 200)
          }}
        >
          ‹ Volver a eventos
        </button>

        {loading && <p className="catering__note">Cargando evento…</p>}

        {!loading && error && <p className="event-edit-modal__error">{error}</p>}

        {!loading && !error && evento && (
          <>
            <header className="evento-detail__head">
              <div className="evento-detail__headtext">
                <span className={`event-state-badge event-state-badge--${evento.estado}`}>{evento.estado}</span>
                <h1 className="evento-detail__title">{evento.nombre}</h1>
                <dl className="evento-detail__meta">
                  <div className="evento-detail__metaitem">
                    <dt>Lugar</dt>
                    <dd>{evento.lugar}</dd>
                  </div>
                  <div className="evento-detail__metaitem">
                    <dt>Fecha</dt>
                    <dd>{formatFecha(evento.fecha_hora)}</dd>
                  </div>
                  <div className="evento-detail__metaitem">
                    <dt>Aforo</dt>
                    <dd>{evento.aforo} personas</dd>
                  </div>
                </dl>
                {evento.descripcion && <p className="evento-detail__desc">{evento.descripcion}</p>}
              </div>
              {evento.imagen_url && (
                <img className="evento-detail__img" src={evento.imagen_url} alt={evento.nombre} />
              )}
            </header>

            <div className="evento-detail__catering">
              <div className="catering__head">
                <h2 className="catering__title">Catering de este evento</h2>
                <p className="catering__sub">
                  {catering.length} {catering.length === 1 ? 'item' : 'items'}
                  {totalEstimado > 0 && ` · estimado ${formatPrecio(totalEstimado)} por persona`}
                </p>
              </div>

              {canManage && (
                <div className="evento-detail__actions">
                  {!formOpen && (
                    <button
                      type="button"
                      className="event-new-btn"
                      onClick={() => {
                        setFormError('')
                        setFormOpen(true)
                      }}
                    >
                      + Agregar catering
                    </button>
                  )}
                  <button
                    type="button"
                    className="confirm-btn"
                    onClick={() => {
                      setLoading(true)
                      load()
                    }}
                  >
                    Recargar
                  </button>
                </div>
              )}

              {formOpen && (
                <div className="catering-form-wrap">
                  <CateringForm
                    onSubmit={handleCreate}
                    onCancel={() => {
                      setFormOpen(false)
                      setFormError('')
                    }}
                    saving={saving}
                    error={formError}
                  />
                </div>
              )}

              {catering.length === 0 ? (
                <p className="catering__note">Este evento todavia no tiene catering cargado.</p>
              ) : (
                <div className="catering__grid">
                  {catering.map((item) => (
                    <article
                      key={item.id}
                      className={`catering__card${item.activo ? '' : ' catering__card--inactive'}`}
                    >
                      <span className="catering__tag">{item.categoria}</span>
                      <h3 className="catering__name">{item.nombre}</h3>
                      <p className="catering__desc">{item.descripcion || 'Sin descripcion'}</p>
                      <p className="catering__price">{formatPrecio(item.precio)}</p>
                      {canManage && (
                        <div className="catering__actions">
                          <button
                            type="button"
                            className="event-edit-btn"
                            disabled={actionId === item.id}
                            onClick={() => handleToggle(item)}
                          >
                            {item.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <button
                            type="button"
                            className="event-delete-btn"
                            disabled={actionId === item.id}
                            onClick={() => handleDelete(item)}
                          >
                            Borrar
                          </button>
                        </div>
                      )}
                      {!item.activo && <span className="catering__off">Inactivo</span>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  )
}