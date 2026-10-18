import { useEffect, useMemo, useState } from 'react'
import AdminNav from './AdminNav'
import './styles/dashboard.css'
import './styles/god.css'

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Entradas', href: '/entradas', d: 'M3 7c3 0 4 2 4 5s-1 5-4 5l1 4 18-3V3L3 7zM4 12h8' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

const STORAGE_KEY = 'timeqr_estacionamientos'
const EMPTY_FORM = { nombre: '', lugar: '', capacidad: '', precio: '', estado: 'disponible' }

function loadInitial() {
  const SEED = [
    { id: 'playa-norte', nombre: 'Playa Norte', lugar: 'Av. Principal 123', capacidad: 120, ocupados: 35, precio: 2500, estado: 'disponible' },
    { id: 'playa-sur', nombre: 'Playa Sur — VIP', lugar: 'Calle Secundaria 456', capacidad: 60, ocupados: 60, precio: 4000, estado: 'lleno' },
    { id: 'subsuelo', nombre: 'Subsuelo Cubierto', lugar: 'Mismo predio · Nivel -1', capacidad: 80, ocupados: 12, precio: 3000, estado: 'disponible' },
  ]
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    // JSON.parse puede devolver null u otro tipo: si no es array, se ignora.
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // almacenamiento corrupto: se cae al seed
  }
  return SEED
}

export default function EstacionamientosView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const [items, setItems] = useState(loadInitial)
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // almacenamiento no disponible, se ignora
    }
  }, [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((i) =>
      `${i.nombre} ${i.lugar} ${i.estado}`.toLowerCase().includes(q),
    )
  }, [items, query])

  const totalCapacidad = items.reduce((acc, i) => acc + Number(i.capacidad || 0), 0)
  const totalOcupados = items.reduce((acc, i) => acc + Number(i.ocupados || 0), 0)
  const disponibles = items.filter((i) => i.estado === 'disponible').length

  const stats = [
    { label: 'Playas', value: String(items.length) },
    { label: 'Capacidad', value: String(totalCapacidad) },
    { label: 'Ocupados', value: String(totalOcupados) },
    { label: 'Disponibles', value: String(disponibles) },
  ]

  function setField(name) {
    return (e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.nombre.trim() || !form.lugar.trim() || !form.capacidad) return
    if (editingId) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === editingId
            ? { ...i, nombre: form.nombre.trim(), lugar: form.lugar.trim(), capacidad: Number(form.capacidad), precio: Number(form.precio || 0), estado: form.estado }
            : i,
        ),
      )
      setEditingId(null)
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: `playa-${Date.now()}`,
          nombre: form.nombre.trim(),
          lugar: form.lugar.trim(),
          capacidad: Number(form.capacidad),
          ocupados: 0,
          precio: Number(form.precio || 0),
          estado: form.estado,
        },
      ])
    }
    setForm(EMPTY_FORM)
  }

  function handleEdit(item) {
    setEditingId(item.id)
    setForm({
      nombre: item.nombre,
      lugar: item.lugar,
      capacidad: String(item.capacidad),
      precio: String(item.precio ?? ''),
      estado: item.estado,
    })
  }

  function handleDelete(id) {
    setItems((prev) => prev.filter((i) => i.id !== id))
    if (editingId === id) {
      setEditingId(null)
      setForm(EMPTY_FORM)
    }
  }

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

      <section className="catering catering--page" aria-label="Estacionamientos">
        <div className="catering__head">
          <h2 className="catering__title">Estacionamientos</h2>
          <p className="catering__sub">Gestión de playas y cupos por evento — categoría principal del panel</p>
        </div>

        <div className="catering__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="catering__stat">
              <p className="catering__stat-value">{stat.value}</p>
              <p className="catering__stat-label">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="event-search" role="search" style={{ marginBottom: '1rem' }}>
          <div className="InputContainer">
            <input
              className="input"
              placeholder="Buscar por nombre, lugar o estado..."
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar estacionamiento"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="catering__card" style={{ marginBottom: '1.5rem' }}>
          <h3 className="catering__name">{editingId ? 'Editar playa' : 'Nueva playa'}</h3>
          <div style={{ display: 'grid', gap: '0.6rem', marginTop: '0.8rem' }}>
            <label className="event-form-label">
              Nombre *
              <input className="event-form-input" value={form.nombre} onChange={setField('nombre')} maxLength={120} placeholder="Ej: Playa Norte" />
            </label>
            <label className="event-form-label">
              Lugar / referencia *
              <input className="event-form-input" value={form.lugar} onChange={setField('lugar')} maxLength={200} placeholder="Ej: Av. Principal 123" />
            </label>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label className="event-form-label" style={{ flex: 1, minWidth: 140 }}>
                Capacidad *
                <input className="event-form-input" type="number" min="1" value={form.capacidad} onChange={setField('capacidad')} placeholder="100" />
              </label>
              <label className="event-form-label" style={{ flex: 1, minWidth: 140 }}>
                Precio ($)
                <input className="event-form-input" type="number" min="0" value={form.precio} onChange={setField('precio')} placeholder="2500" />
              </label>
              <label className="event-form-label" style={{ flex: 1, minWidth: 140 }}>
                Estado
                <select className="event-form-input" value={form.estado} onChange={setField('estado')}>
                  <option value="disponible">Disponible</option>
                  <option value="lleno">Lleno</option>
                  <option value="cerrado">Cerrado</option>
                </select>
              </label>
            </div>
          </div>
          <div className="catering__actions" style={{ marginTop: '0.8rem' }}>
            <button type="submit" className="confirm-btn">
              {editingId ? 'Guardar cambios' : 'Agregar playa'}
            </button>
            {editingId && (
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setEditingId(null)
                  setForm(EMPTY_FORM)
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {filtered.length === 0 && (
          <p className="catering__note">Sin resultados para “{query.trim()}”.</p>
        )}

        <div className="catering__grid">
          {filtered.map((item) => {
            const libres = Math.max(Number(item.capacidad || 0) - Number(item.ocupados || 0), 0)
            const pct = item.capacidad ? Math.min(Math.round((Number(item.ocupados || 0) / Number(item.capacidad)) * 100), 100) : 0
            return (
              <article key={item.id} className="catering__card">
                <span className="catering__tag">{item.estado}</span>
                <h3 className="catering__name">{item.nombre}</h3>
                <p className="catering__desc">{item.lugar}</p>
                <p className="catering__desc">
                  Capacidad: <b>{item.capacidad}</b> · Libres: <b>{libres}</b> · Ocupación: <b>{pct}%</b>
                </p>
                <p className="catering__price">
                  $ {Number(item.precio ?? 0).toLocaleString('es-AR')}
                </p>
                <div className="catering__actions">
                  <button type="button" className="event-edit-btn" onClick={() => handleEdit(item)}>
                    Editar
                  </button>
                  <button type="button" className="event-delete-btn" onClick={() => handleDelete(item.id)} aria-label={`Borrar ${item.nombre}`}>
                    Borrar
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </main>
  )
}
