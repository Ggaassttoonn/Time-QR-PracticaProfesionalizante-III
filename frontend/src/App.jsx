import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './App.css'

const PANEL_IMAGE = '/Diseños/Captura de pantalla 2026-09-08 192032.png'

function getEntradaTokenFromPath() {
  const match = window.location.pathname.match(/^\/entrada\/([^/]+)\/?$/)
  return match ? match[1] : null
}

function getRoute() {
  if (getEntradaTokenFromPath()) return 'entrada'
  if (window.location.pathname.startsWith('/dashboard')) return 'dashboard'
  return 'login'
}

function App() {
  const [loggedIn, setLoggedIn] = useState(() => {
    try {
      const raw = localStorage.getItem('timeqr_session')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [email, setEmail] = useState(() => localStorage.getItem('timeqr_email') ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem('timeqr_email')))
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [, forceRender] = useState(0)

  const [entrada, setEntrada] = useState(null)
  const [entradaUrl, setEntradaUrl] = useState('')
  const [entradaQr, setEntradaQr] = useState(null)
  const [entradaBusy, setEntradaBusy] = useState(false)

  async function handleGenerateEntrada() {
    setEntradaBusy(true)
    setEntradaQr(null)
    setEntradaUrl('')
    try {
      const res = await fetch('/api/entrada', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const url = `${window.location.origin}/entrada/${data.token}`
      const qr = await QRCode.toDataURL(url, {
        width: 340,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })
      setEntrada(data)
      setEntradaUrl(url)
      setEntradaQr(qr)
    } catch {
      setEntradaUrl('')
      setEntradaQr(null)
    } finally {
      setEntradaBusy(false)
    }
  }

  function navigate(pathname) {
    window.history.pushState(null, '', pathname)
    forceRender((n) => n + 1)
  }

  async function performLogin(emailValue, _password) {
    setSubmitting(true)
    setFormError('')
    const userEmail = (emailValue ?? '').trim() || 'demo@timeqr.app'
    const user = { email: userEmail, name: userEmail.split('@')[0] }
    localStorage.setItem('timeqr_session', JSON.stringify(user))
    if (remember) {
      localStorage.setItem('timeqr_email', userEmail)
    } else {
      localStorage.removeItem('timeqr_email')
    }
    setLoggedIn(user)
    setSubmitting(false)
    navigate('/dashboard')
  }

  async function handleFormSubmit(event) {
    event.preventDefault()
    await performLogin(email, password)
  }

  function handleLogout() {
    localStorage.removeItem('timeqr_session')
    setLoggedIn(null)
    setPassword('')
    if (!remember) setEmail('')
    navigate('/')
  }

  const entranceToken = getEntradaTokenFromPath()
  const route = getRoute()

  if (route === 'entrada') {
    return <EntranceView token={entranceToken} />
  }

  if (route === 'dashboard' && loggedIn) {
    return (
      <main className="dashboard-wrap">
        <DashboardView user={loggedIn} onLogout={handleLogout} />
      </main>
    )
  }

  if (loggedIn) {
    return (
      <main className="login-wrap">
        <div className="login-card">
          <section className="form-side">
            <header className="brand">
              <span className="brand-mark" aria-hidden="true">
                QR
              </span>
              <span className="brand-name">Time QR</span>
            </header>

            <div className="form-heading">
              <h1>¡Hola, {loggedIn.name ?? loggedIn.email}!</h1>
              <p>Sesión iniciada correctamente.</p>
            </div>

            <div className="demo-hint" style={{ margin: 'auto 0 28px' }}>
              {entrada
                ? `${entrada.eventName} — estado: ${entrada.status}`
                : 'Generá una entrada para ver cómo funciona el QR.'}
            </div>

            <button className="btn btn-ghost" onClick={handleLogout}>
              Cerrar sesión
            </button>

            <a className="btn btn-primary" href="/dashboard" style={{ marginTop: 12 }}>
              Panel admin
            </a>
          </section>

          <aside className="qr-side">
            <span className="qr-deco qr-deco-1" aria-hidden="true" />
            <span className="qr-deco qr-deco-2" aria-hidden="true" />
            <span className="qr-deco qr-deco-3" aria-hidden="true" />

            <div className="qr-copy">
              <h2>Tu entrada</h2>
              <p>Escaneá el código para verificar tu acceso al evento.</p>
            </div>

            <div className="qr-box" style={{ width: 300, height: 300 }}>
              {entradaQr ? (
                <img src={entradaQr} alt="Código QR de tu entrada" />
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={handleGenerateEntrada}
                  disabled={entradaBusy}
                >
                  {entradaBusy ? 'Generando…' : 'Generar mi entrada'}
                </button>
              )}
            </div>

            {entradaQr && (
              <p
                style={{
                  fontSize: 12,
                  wordBreak: 'break-all',
                  color: 'var(--text-soft)',
                  maxWidth: 260,
                }}
              >
                {entradaUrl}
              </p>
            )}
          </aside>
        </div>
      </main>
    )
  }

  return (
    <main className="login-wrap">
      <div className="login-card">
        <section className="form-side">
          <header className="brand">
            <span className="brand-mark" aria-hidden="true">
              QR
            </span>
            <span className="brand-name">Time QR</span>
          </header>

          <div className="form-heading">
            <h1>Iniciar sesión</h1>
            <p>Bienvenido de nuevo. Ingresá tus datos para continuar.</p>
          </div>

          <form className="login-form" onSubmit={handleFormSubmit} noValidate>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.com"
                autoComplete="email"
              />
            </label>

            <label className="field">
              <span className="field-label">Contraseña</span>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            <div className="form-row">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Recordarme</span>
              </label>
              <a href="#" onClick={(e) => e.preventDefault()}>
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            {formError && <p className="form-error">{formError}</p>}

            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="divider">
            <span>o</span>
          </div>

          <p className="signup">
            ¿No tenés cuenta?{' '}
            <a href="#" onClick={(e) => e.preventDefault()}>
              Registrate gratis
            </a>
          </p>
        </section>

        <aside className="qr-side">
          <img
            className="panel-image"
            src={PANEL_IMAGE}
            alt="Diseño de pantalla de inicio de sesión"
          />
        </aside>
      </div>
    </main>
  )
}

export default App

function DashboardView({ user, onLogout }) {
  const [entradas, setEntradas] = useState([])
  const [stats, setStats] = useState({ total: 0, valida: 0, usada: 0, expirada: 0 })
  const [pageError, setPageError] = useState('')
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    setPageError('')
    try {
      const res = await fetch('/api/entradas')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntradas(data.entradas)
      setStats(data.stats)
    } catch {
      setPageError('No se pudo cargar el listado de entradas.')
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  async function handleCreate() {
    setCreating(true)
    setPageError('')
    try {
      const res = await fetch('/api/entrada', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await load()
    } catch {
      setPageError('No se pudo generar la entrada.')
    } finally {
      setCreating(false)
    }
  }

  async function handleAction(token, action) {
    setBusy(true)
    setPageError('')
    try {
      const res = await fetch(`/api/entrada/${token}/${action}`, { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await load()
    } catch {
      setPageError('No se pudo actualizar la entrada.')
    } finally {
      setBusy(false)
    }
  }

  const statCards = [
    { label: 'Total', value: stats.total, tone: 'default' },
    { label: 'Válidas', value: stats.valida, tone: 'ok' },
    { label: 'Usadas', value: stats.usada, tone: 'warn' },
    { label: 'Expiradas', value: stats.expirada, tone: 'danger' },
  ]

  const statusColor = {
    valida: 'ok',
    usada: 'warn',
    expirada: 'danger',
  }

  return (
    <div className="dashboard">
      <header className="dash-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            QR
          </span>
          <span className="brand-name">Time QR</span>
        </div>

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
        <button className="btn btn-primary" onClick={handleCreate} disabled={creating || busy}>
          {creating ? 'Generando…' : 'Generar entrada'}
        </button>
      </div>

      <div className="stat-grid">
        {statCards.map((card) => (
          <div key={card.label} className={`stat-card stat-${card.tone}`}>
            <span className="stat-value">{card.value}</span>
            <span className="stat-label">{card.label}</span>
          </div>
        ))}
      </div>

      {pageError && <p className="form-error">{pageError}</p>}

      <div className="dash-table">
        <div className="table-row table-head">
          <span>Evento</span>
          <span>Token</span>
          <span>Estado</span>
          <span>Creada</span>
          <span>Expira</span>
          <span>Acciones</span>
        </div>

        {busy && entradas.length === 0 ? (
          <div className="table-empty">Cargando…</div>
        ) : entradas.length === 0 ? (
          <div className="table-empty">
            Todavía no hay entradas. Generá la primera para probar el flujo.
          </div>
        ) : (
          entradas.map((e) => (
            <div className="table-row" key={e.token}>
              <span className="tr-strong">{e.eventName}</span>
              <span className="tr-token" title={e.token}>
                {e.token.slice(0, 8)}…
              </span>
              <span>
                <b className={`badge badge-${statusColor[e.status]}`}>{e.status}</b>
              </span>
              <span>{new Date(e.createdAt).toLocaleString()}</span>
              <span>{new Date(e.expiresAt).toLocaleString()}</span>
              <span className="table-actions">
                {e.status === 'valida' && (
                  <>
                    <button
                      className="btn btn-small"
                      onClick={() => handleAction(e.token, 'usar')}
                      disabled={busy}
                    >
                      Usar
                    </button>
                    <button
                      className="btn btn-small btn-danger"
                      onClick={() => handleAction(e.token, 'expirar')}
                      disabled={busy}
                    >
                      Expirar
                    </button>
                  </>
                )}
                {e.status !== 'valida' && <span className="tr-faint">—</span>}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function EntranceView({ token }) {
  const [status, setStatus] = useState('loading')
  const [entrada, setEntrada] = useState(null)
  const [using, setUsing] = useState(false)

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const res = await fetch(`/api/entrada/${token}`)
      if (res.status === 404) {
        setEntrada(null)
        setStatus('no-existe')
        return
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntrada(data)
      setStatus(data.status)
    } catch {
      setStatus('error')
    }
  }, [token])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    load()
  }, [load])

  async function handleUsar() {
    setUsing(true)
    try {
      const res = await fetch(`/api/entrada/${token}/usar`, { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setEntrada(data)
      setStatus(data.status)
    } catch {
      setStatus('error')
    } finally {
      setUsing(false)
    }
  }

  const copy = {
    loading: { title: 'Verificando entrada…', dot: 'var(--text-soft)' },
    'no-existe': { title: 'Entrada inválida', dot: 'var(--danger)' },
    expirada: { title: 'Entrada expirada', dot: 'var(--danger)' },
    usada: { title: 'Esta entrada ya fue usada', dot: '#d98e04' },
    valida: { title: 'Entrada válida', dot: 'var(--ok)' },
    error: { title: 'Sin conexión con el servidor', dot: 'var(--danger)' },
  }[status]

  return (
    <main className="welcome">
      <div className="welcome-card">
        <span className="welcome-check" style={{ background: copy.dot, color: '#fff' }}>
          {status === 'valida' ? '✓' : '!'}
        </span>
        <h1>{copy.title}</h1>
        <p>{entrada ? entrada.eventName : 'Escaneá este código contra una entrada real.'}</p>

        {status === 'valida' && (
          <button className="btn btn-primary" onClick={handleUsar} disabled={using} style={{ width: '100%' }}>
            {using ? 'Confirmando…' : 'Marcar como usada'}
          </button>
        )}

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            window.history.replaceState(null, '', '/')
            window.location.reload()
          }}
          style={{ display: 'inline-block', marginTop: 22, fontSize: 14 }}
        >
          Volver al inicio
        </a>
      </div>
    </main>
  )
}