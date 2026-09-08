import Brand from './Brand'
import EventoCard from './EventoCard'
import { eventos } from '../data/eventos'
import './styles/dashboard.css'

export default function DashboardView({ user, onLogout }) {
  return (
    <main className="dashboard-wrap">
      <div className="dashboard-blobs" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
      </div>

      <div className="dashboard">
        <header className="dash-header">
          <Brand />
          <nav className="dash-nav">
            <a href="/">Mi entrada</a>
            <button className="btn btn-ghost" onClick={onLogout}>
              Cerrar sesión
            </button>
          </nav>
        </header>

        <div className="dash-title">
          <div>
            <h1>Panel admin de entradas</h1>
            <p>{user.name ?? user.email} · Administración y prueba del flujo QR</p>
          </div>
        </div>

        <div className="eventos-section">
          <h2 className="eventos-title">Eventos</h2>
          <div className="eventos-row">
            {eventos.map((evento) => (
              <EventoCard key={evento.name} evento={evento} />
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}