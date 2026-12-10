// =============================================================================
// ARCHIVO: frontend/src/components/QrApproveView.jsx
// FUNCION: Vista de aprobacion de login por QR (/qr-login/:id).
// Se abre en el celular al escanear el QR de la PC y permite autorizar el inicio de sesion.
// =============================================================================
import { useCallback, useState } from 'react'
import Confetti from './Confetti'
import { useMouseParallax } from '../hooks/useParallax'
import { approveQrLoginSession, login as loginBackend, saveSession } from '../api/client'
import './styles/entrance.css'
import './styles/login.css'
import './styles/premium.css'
import './styles/god.css'

export default function QrApproveView({ sessionId, qrToken, user, auth, theme, onNavigate }) {
  const [status, setStatus] = useState('idle') // 'idle' | 'approving' | 'approved' | 'error'
  const [errorMsg, setErrorMsg] = useState('')
  // El token invalido se deriva al render (sin efecto): no hay nada que aprobar.
  const tokenInvalido = !sessionId || !qrToken
  const statusView = tokenInvalido ? 'error' : status
  const errorView = tokenInvalido ? 'El enlace del QR no contiene un token válido.' : errorMsg
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const mouse = useMouseParallax(8)

  const handleApprove = useCallback(async (forceAuthenticated = false) => {
    if (!sessionId || !qrToken) {
      setStatus('error')
      setErrorMsg('El enlace del QR está incompleto o es inválido.')
      return
    }
    if (!forceAuthenticated && !user) {
      setStatus('idle')
      return
    }
    setStatus('approving')
    setErrorMsg('')
    try {
      await approveQrLoginSession(sessionId, qrToken)
      setStatus('approved')
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message || 'No se pudo aprobar el inicio de sesión')
    }
  }, [sessionId, qrToken, user])


  async function handleLoginAndApprove(e) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setErrorMsg('Completá tu email y contraseña para autorizar el acceso')
      return
    }
    setLoginBusy(true)
    setErrorMsg('')
    try {
      const data = await loginBackend(email.trim(), password)
      saveSession(data.user)
      auth?.acceptSession?.(data.user)
      await handleApprove(true)
    } catch (err) {
      setErrorMsg(err.message || 'Credenciales inválidas')
    } finally {
      setLoginBusy(false)
    }
  }

  const isApproved = statusView === 'approved'
  const isError = statusView === 'error'
  const dotColor = isApproved ? 'var(--ok)' : isError ? 'var(--danger)' : 'var(--accent)'

  return (
    <main className="welcome glass-welcome">
      <Confetti active={isApproved} count={110} />
      <div
        className={`welcome-card glass${isApproved ? ' glow' : ''}`}
        style={{
          maxWidth: 440,
          width: '100%',
          transform: `perspective(900px) rotateY(${mouse.x * 0.1}deg) rotateX(${mouse.y * -0.1}deg)`,
        }}
      >
        {theme && (
          <button
            className="theme-toggle"
            onClick={theme.toggle}
            type="button"
            aria-label="Cambiar tema"
            style={{ position: 'absolute', top: 14, right: 14 }}
          >
            {theme.isDark ? '☀️' : '🌙'}
          </button>
        )}

        <span
          className="welcome-check"
          style={{
            background: dotColor,
            color: '#fff',
            boxShadow: isApproved ? '0 0 24px rgba(47, 191, 113, 0.5)' : 'none',
          }}
        >
          {isApproved ? '✓' : isError ? '!' : 'QR'}
        </span>

        {isApproved ? (
          <>
            <h1>Sesión confirmada</h1>
            <p>Ya podés continuar usando Time QR en tu computadora.</p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => (onNavigate ? onNavigate('/dashboard') : window.location.assign('/dashboard'))}
            >
              Ir a mi panel
            </button>
          </>
        ) : (
          <>
            <h1>Autorizar ingreso por QR</h1>
            <p style={{ marginBottom: 20 }}>
              Confirmá el acceso para iniciar sesión automáticamente en el otro dispositivo.
            </p>

            {user ? (
              <div style={{ display: 'grid', gap: 12, textAlign: 'left' }}>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--panel-bg)',
                    fontSize: 13.5,
                  }}
                >
                  <div style={{ color: 'var(--text-soft)', fontSize: 12 }}>Conectado como</div>
                  <strong style={{ color: 'var(--text)' }}>{user.name ?? user.email}</strong>
                  <div style={{ color: 'var(--text-soft)', fontSize: 12 }}>{user.email} · {user.rol}</div>
                </div>

                {errorView && (
                  <p className="form-error" role="alert" style={{ margin: 0, textAlign: 'center' }}>
                    {errorView}
                  </p>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleApprove()}
                  disabled={statusView === 'approving'}
                  style={{ width: '100%' }}
                >
                  {statusView === 'approving' ? 'Autorizando…' : 'Aprobar inicio de sesión'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleLoginAndApprove} style={{ display: 'grid', gap: 14, textAlign: 'left' }} noValidate>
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
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </label>

                {errorView && (
                  <p className="form-error" role="alert" style={{ margin: 0 }}>
                    {errorView}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loginBusy || statusView === 'approving'}
                  style={{ width: '100%' }}
                >
                  {loginBusy || statusView === 'approving' ? 'Autorizando…' : 'Ingresar y aprobar QR'}
                </button>
              </form>
            )}
          </>
        )}

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            if (onNavigate) onNavigate('/')
            else window.location.assign('/')
          }}
          style={{ display: 'inline-block', marginTop: 22, fontSize: 14 }}
        >
          Volver al inicio
        </a>
      </div>
    </main>
  )
}
