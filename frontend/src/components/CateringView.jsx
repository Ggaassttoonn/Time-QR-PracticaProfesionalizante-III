import { useCallback, useEffect, useState } from 'react'
import AdminNav from './AdminNav'
import { listCatering } from '../api/client'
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

const formatPrecio = (precio) =>
  `$ ${Number(precio ?? 0).toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`

export default function CateringView({ user, onLogout, theme, onOpenPalette, onNavigate }) {
  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const res = await listCatering()
      setItems(res.catering)
    } catch (err) {
      setError(err.message || 'No se pudo cargar el catalogo')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial de datos desde la API: setState ocurre tras el await,
    // por lo que no hay render en cascada sincronico.
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  const categorias = [...new Set(items.map((item) => item.categoria))].sort()
  const eventosConCatering = new Set(items.map((item) => item.evento_id)).size

  const stats = [
    { label: 'Items', value: String(items.length) },
    { label: 'Categorias', value: String(categorias.length) },
    { label: 'Eventos', value: String(eventosConCatering) },
  ]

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

      <section className="catering catering--page" aria-label="Catalogo de catering">
        <div className="catering__head">
          <h2 className="catering__title">Catering</h2>
          <p className="catering__sub">Catalogo maestro — cada evento ofrece su propia seleccion</p>
        </div>

        <div className="catering__stats">
          {stats.map((stat) => (
            <div key={stat.label} className="catering__stat">
              <p className="catering__stat-value">{stat.value}</p>
              <p className="catering__stat-label">{stat.label}</p>
            </div>
          ))}
        </div>

        {loading && <p className="catering__note">Cargando catalogo…</p>}
        {!loading && error && <p className="event-edit-modal__error">{error}</p>}

        {!loading && !error && items.length === 0 && (
          <p className="catering__note">
            Todavia no hay catering cargado. Agregalo desde el detalle de un evento.
          </p>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="catering__grid">
            {items.map((item) => (
              <article
                key={item.id}
                className={`catering__card${item.activo ? '' : ' catering__card--inactive'}`}
              >
                <span className="catering__tag">{item.categoria}</span>
                <h3 className="catering__name">{item.nombre}</h3>
                <p className="catering__desc">{item.descripcion || 'Sin descripcion'}</p>
                <p className="catering__price">{formatPrecio(item.precio)}</p>
                <div className="catering__actions">
                  <button
                    type="button"
                    className="event-edit-btn"
                    onClick={() => onNavigate(`/eventos/${item.evento_id}`)}
                  >
                    Ver evento
                  </button>
                </div>
                {!item.activo && <span className="catering__off">Inactivo</span>}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}