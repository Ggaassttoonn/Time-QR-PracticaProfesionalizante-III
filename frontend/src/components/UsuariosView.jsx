// =============================================================================
// ARCHIVO: frontend/src/components/UsuariosView.jsx
// FUNCION: Vista de Administracion de Usuarios (/usuarios - exclusiva rol "admin").
// Lista los usuarios registrados y permite cambiar su rol (admin, organizer, staff, participant).
// =============================================================================
import { useState, useEffect } from 'react'
import AdminNav from './AdminNav'
import { fetchUsers, updateUserRol } from '../api/client'
import './styles/dashboard.css'
import './styles/god.css'

const ROLES = ['admin', 'organizer', 'staff', 'participant']

const NAV = [
  { label: 'Panel', href: '/dashboard', d: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M9 21v-6h6v6' },
  { label: 'Eventos', href: '/dashboard#eventos', d: 'M8 3v6m8-6v6M4 5h16v3c0 2.5-2 4-4 4s-4-1.5-4-4-2 4-4 4-4-1.5-4-4zM6 16h12M6 19h12' },
  { label: 'Catering', href: '/catering', d: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9M12 4V2M5 17h14' },
  { label: 'Mis Tickets', href: '/billetera', d: 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12M15 12h7v5h-7a2.5 2.5 0 0 1 0-5Z' },
  { label: 'Estacionamientos', href: '/estacionamientos', d: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 17V7h4a3.5 3.5 0 0 1 0 7H9' },
  { label: 'Calendario', href: '/calendario', d: 'M5 6h14v14H5zM8 3v5M16 3v5M5 10h14M9 14h6M9 17h4' },
  { label: 'Admins', href: '/usuarios', roles: ['admin'], d: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7zM9 12l2 2 4-4' },
]

export default function UsuariosView({ user, onLogout, theme, onNavigate }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        setError('')
        const data = await fetchUsers()
        if (!cancelled) {
          setUsers(data.usuarios || [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Error al cargar usuarios')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function cambiarRol(id, rol) {
    try {
      await updateUserRol(id, rol)
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, rol } : u)),
      )
    } catch (err) {
      setError(err.message || 'Error al actualizar rol')
    }
  }

  const pathname = window.location.pathname
  const navItems = NAV.filter((item) => !item.roles || item.roles.includes(user?.rol)).map((item) => ({
    ...item,
    label: (user?.rol === 'organizer' || user?.rol === 'admin') && item.label === 'Mis Tickets' ? 'Escaner' : item.label,
    active: item.href.startsWith('/') ? pathname === item.href : false,
  }))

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
            <button className="btn-glass" onClick={onLogout}>
              Cerrar sesión
            </button>
          </>
        }
      />

      <section className="dash-main">
        <div className="users-panel">
          <div className="topbar">
            <div className="topbar-title">
              <h1>Usuarios</h1>
              <p>Panel admin · {user.name ?? user.email} · Gestión de roles</p>
            </div>
            <span className="users-count">{users.length} usuarios</span>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div className="users-table-wrap">
            {loading ? (
              <div className="loading">Cargando usuarios...</div>
            ) : (
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Nombre</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u.email === user.email
                    return (
                      <tr key={u.id}>
                        <td data-label="Email" className="user-email">{u.email}</td>
                        <td data-label="Nombre" className="user-name">{u.name}</td>
                        <td data-label="Rol">
                          <span className={`role-badge role-badge--${u.rol}`}>{u.rol}</span>
                        </td>
                        <td data-label="Acciones">
                          <select
                            className="role-select"
                            value={u.rol}
                            disabled={isSelf}
                            onChange={(e) => cambiarRol(u.id, e.target.value)}
                            aria-label={`Cambiar rol de ${u.name}`}
                          >
                            {ROLES.map((rol) => (
                              <option key={rol} value={rol}>{rol}</option>
                            ))}
                          </select>
                          {isSelf && <span className="role-self">sos vos</span>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
