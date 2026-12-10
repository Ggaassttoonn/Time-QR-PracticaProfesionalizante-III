// =============================================================================
// ARCHIVO: frontend/src/components/LoginView.jsx
// FUNCION: Vista de acceso al sistema. Contiene los formularios y botones de:
//   - Inicio de sesion con email/contrasena y registro de nuevos usuarios.
//   - Recuperacion y reseteo de contrasena.
//   - Boton "Continuar con Google" (Google Identity Services / OAuth 2.0).
//   - Inicio de sesion escaneando codigo QR (useQrLogin).
// =============================================================================
import { useEffect, useState } from 'react'
import Brand from './Brand'
import useEntradaQr from '../hooks/useEntradaQr'
import useQrLogin from '../hooks/useQrLogin'
import Confetti from './Confetti'
import { useMouseParallax } from '../hooks/useParallax'
import {
  register,
  forgotPassword,
  resetPassword,
  fetchGoogleAuthConfig,
} from '../api/client'
import { googleErrorMessage } from '../utils/googleAuthError'
import './styles/login.css'
import './styles/premium.css'
import './styles/god.css'

const PANEL_IMAGE = '/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg'
const PANEL_IMAGE_LUEGO = '/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg'
const PANEL_IMAGE_TERCERA = '/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg'

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds) || 0)
  const mins = Math.floor(s / 60)
  const rem = s % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

export default function LoginView({
  mode,
  user,
  auth,
  onSubmit,
  onLogout,
  onGoDashboard,
  onNavigate,
  theme,
}) {
  const {
    eventos,
    selectedEventoId,
    setSelectedEventoId,
    entrada,
    url,
    qr,
    busy,
    error,
    generar,
  } = useEntradaQr({ habilitado: Boolean(user) })

  const [celebrate, setCelebrate] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotStep, setForgotStep] = useState('email')
  const [forgotMsg, setForgotMsg] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotBusy, setForgotBusy] = useState(false)
  const [forgotPasswordValue, setForgotPasswordValue] = useState('')
  const [forgotToken, setForgotToken] = useState('')
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regNombre, setRegNombre] = useState('')
  const [regError, setRegError] = useState('')
  const [regMsg, setRegMsg] = useState('')
  const [regBusy, setRegBusy] = useState(false)
  const [regShowPassword, setRegShowPassword] = useState(false)
  const [regShowConfirm, setRegShowConfirm] = useState(false)
  const [regConfirm, setRegConfirm] = useState('')
  const [regTerms, setRegTerms] = useState(false)
  const [googleConfig, setGoogleConfig] = useState(() => ({
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || null,
    redirectEnabled: false,
  }))
  const [googleBusy, setGoogleBusy] = useState(false)
  const mouse = useMouseParallax(8)

  useEffect(() => {
    fetchGoogleAuthConfig()
      .then((cfg) => {
        if (cfg) {
          setGoogleConfig({
            clientId: cfg.clientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || null,
            redirectEnabled: Boolean(cfg.redirectEnabled),
          })
        }
      })
      .catch(() => {
        // Ignorar si aun no respondio el backend
      })
  }, [])

  const qrLogin = useQrLogin({
    onApproved: ({ user: approvedUser }) => {
      auth?.acceptSession?.(approvedUser)
      setCelebrate(true)
      onGoDashboard?.()
    },
  })

  // Celebra cuando aparece un QR nuevo. Se detecta durante el render (patron de React)
  // para no disparar un render extra desde un efecto.
  const [prevQr, setPrevQr] = useState(qr)
  if (qr !== prevQr) {
    setPrevQr(qr)
    if (qr) setCelebrate(true)
  }

  async function handleCopy(text) {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    remember,
    setRemember,
    formError,
    setFormError,
    submitting,
    loginWithGoogle,
  } = auth

  const isQrLoginExpired = qrLogin.session?.status === 'expired'

  // El error se muestra donde el usuario lo va a ver: el formulario de alta o
  // el de inicio de sesion.
  function reportGoogleError(message) {
    if (!message) return
    if (showRegister) setRegError(message)
    else setFormError?.(message)
  }

  function handleGoogleSignIn() {
    if (qrLogin.active) qrLogin.stop()
    setRegMsg('')
    setRegError('')
    setFormError?.('')

    // Google Identity Services solo funciona sobre HTTPS (o localhost). En el
    // servidor de practicas se suele entrar por http://IP:8087: el popup de
    // Google falla o el redirect termina en una URL inaccesible.
    const { protocol, hostname } = window.location
    const esLocal = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname)
    if (protocol !== 'https:' && !esLocal) {
      reportGoogleError(
        'Google solo permite iniciar sesión desde HTTPS (o localhost). Abrí la aplicación con su URL pública HTTPS.',
      )
      return
    }

    const clientId = googleConfig.clientId || import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId) {
      reportGoogleError(
        'Configurá GOOGLE_CLIENT_ID en .env.local para habilitar el inicio de sesión con Google.',
      )
      return
    }

    if (window.google?.accounts?.oauth2) {
      setGoogleBusy(true)
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: async (response) => {
            if (response?.error) {
              setGoogleBusy(false)
              reportGoogleError(googleErrorMessage(response.error))
              return
            }
            if (!response?.access_token) {
              setGoogleBusy(false)
              reportGoogleError(
                'Google no devolvió un token de acceso. Intentá de nuevo.',
              )
              return
            }
            try {
              const loggedUser = await loginWithGoogle?.(
                { accessToken: response.access_token },
                { onError: reportGoogleError },
              )
              if (loggedUser) {
                setCelebrate(true)
                onGoDashboard?.()
              }
            } finally {
              setGoogleBusy(false)
            }
          },
          // Sin esto, un popup bloqueado, un origin_mismatch o un fallo de
          // FedCM dejaban el boton girando para siempre y sin explicacion.
          error_callback: (err) => {
            setGoogleBusy(false)
            reportGoogleError(googleErrorMessage(err?.type, err?.message))
          },
        })
        tokenClient.requestAccessToken({ prompt: 'select_account' })
        return
      } catch (err) {
        setGoogleBusy(false)
        reportGoogleError(googleErrorMessage('unknown', err?.message))
      }
    }

    // Fallback al flujo OAuth 2.0 por redireccion del backend
    window.location.assign('/api/auth/google')
  }

  return (
    <main className="login-wrap">
      <Confetti active={celebrate} count={110} onDone={() => setCelebrate(false)} />
      <div
        className="login-card glass"
        style={{
          transform: `perspective(1000px) rotateY(${mouse.x * 0.08}deg) rotateX(${mouse.y * -0.08}deg)`,
        }}
      >
        <section className="form-side">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <Brand />
            {theme && (
              <button
                className="theme-toggle"
                onClick={theme.toggle}
                aria-label="Cambiar tema"
                type="button"
                style={{ flexShrink: 0 }}
              >
                {theme.isDark ? '☀️ Claro' : '🌙 Oscuro'}
              </button>
            )}
          </div>

          {mode === 'entrada' ? (
            <>
              <div className="form-heading">
                <h1>¡Hola, {user.name ?? user.email}!</h1>
                <p>Sesión iniciada correctamente.</p>
              </div>

              {eventos.length > 0 && (
                <label className="field" style={{ marginBottom: 14 }}>
                  <span className="field-label">Evento para tu entrada</span>
                  <select
                    value={selectedEventoId}
                    onChange={(e) => setSelectedEventoId(e.target.value)}
                    style={{
                      width: '100%',
                      border: '1px solid var(--border)',
                      background: 'var(--input-bg)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px 14px',
                      font: 'inherit',
                      color: 'var(--text)',
                    }}
                  >
                    {eventos.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.nombre} {ev.lugar ? `· ${ev.lugar}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="demo-hint" style={{ margin: 'auto 0 28px' }}>
                {entrada
                  ? `${entrada.eventName} — estado: ${entrada.status}`
                  : 'Generá una entrada para ver cómo funciona el QR.'}
              </div>

              <button className="btn btn-ghost" onClick={onLogout}>
                Cerrar sesión
              </button>

              <button className="btn btn-primary" onClick={onGoDashboard} style={{ marginTop: 12 }}>
                Panel admin
              </button>
            </>
          ) : showRegister ? (
            <form className="login-form" onSubmit={async (e) => {
              e.preventDefault()
              setRegError('')
              setRegMsg('')
              if (!regTerms) { setRegError('Debes aceptar los Terminos y Condiciones'); return }
              if (regPassword !== regConfirm) { setRegError('Las contrasenas no coinciden'); return }
              if (regPassword.length < 8) { setRegError('La contrasena debe tener al menos 8 caracteres'); return }
              setRegBusy(true)
              try {
                 await register(regEmail.trim(), regPassword, regNombre.trim())
                 setEmail(regEmail.trim())
                 setRegPassword("")
                 setRegConfirm("")
                 setRegMsg("Cuenta creada. Ahora iniciá sesión.")
                 setShowRegister(false)
              } catch (err) {
                setRegError(err.message || 'Error al registrarse')
              } finally {
                setRegBusy(false)
              }
            }} noValidate>
              <label className="field">
                <span className="field-label">Tu usuario</span>
                <input type="text" value={regNombre} onChange={(e) => setRegNombre(e.target.value)} placeholder="JohnDoe" autoComplete="username" />
              </label>
              <label className="field">
                <span className="field-label">Email</span>
                <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="tu@email.com" autoComplete="email" />
              </label>
              <label className="field">
                <span className="field-label">Contrasena</span>
                <div className="password-input">
                  <input type={regShowPassword ? 'text' : 'password'} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
                  <button type="button" className="eye" onClick={() => setRegShowPassword((v) => !v)}>{regShowPassword ? 'Ocultar' : 'Ver'}</button>
                </div>
              </label>
              <label className="field">
                <span className="field-label">Confirmar contrasena</span>
                <div className="password-input">
                  <input type={regShowConfirm ? 'text' : 'password'} value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
                  <button type="button" className="eye" onClick={() => setRegShowConfirm((v) => !v)}>{regShowConfirm ? 'Ocultar' : 'Ver'}</button>
                </div>
              </label>
              <label className="remember">
                <input type="checkbox" checked={regTerms} onChange={(e) => setRegTerms(e.target.checked)} />
                <span>Acepto los Terminos y Condiciones</span>
              </label>
              {regError && <p className="form-error">{regError}</p>}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn btn-primary" type="submit" disabled={regBusy}>{regBusy ? 'Creando...' : 'Crear cuenta'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowRegister(false)}>Volver</button>
              </div>
              <div className="divider" style={{ margin: '14px 0 10px' }}>
                <span>o</span>
              </div>
              <button
                type="button"
                className="btn-google"
                onClick={handleGoogleSignIn}
                disabled={submitting || googleBusy || regBusy}
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{googleBusy ? 'Conectando con Google…' : 'Registrarse con Google'}</span>
              </button>
            </form>
          ) : (

            <>
              <form className="login-form" onSubmit={onSubmit} noValidate>
                <div className="login-actions">
                  <button
                    className="btn btn-primary login-action"
                    type="submit"
                    disabled={submitting}
                    onClick={() => {
                      if (qrLogin.active) qrLogin.stop()
                      setRegMsg('')
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <line x1="6" y1="10" x2="6" y2="10" />
                      <line x1="10" y1="10" x2="10" y2="10" />
                      <line x1="14" y1="10" x2="14" y2="10" />
                      <line x1="18" y1="10" x2="18" y2="10" />
                      <line x1="6" y1="14" x2="6" y2="14" />
                      <line x1="10" y1="14" x2="10" y2="14" />
                      <line x1="14" y1="14" x2="14" y2="14" />
                      <line x1="18" y1="14" x2="18" y2="14" />
                    </svg>
                    <span>{submitting ? 'Ingresando…' : 'Iniciar sesión'}</span>
                  </button>

                  <button
                    className={`btn btn-qr login-action${qrLogin.active ? ' is-active' : ''}`}
                    type="button"
                    onClick={() => (qrLogin.active ? qrLogin.stop() : qrLogin.start())}
                    aria-pressed={qrLogin.active}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="3" width="6" height="6" rx="1" />
                      <rect x="15" y="3" width="6" height="6" rx="1" />
                      <rect x="3" y="15" width="6" height="6" rx="1" />
                      <path d="M15 15h.01M18 15h.01M15 18h.01M18 18h.01M15 12h.01M18 12h.01" />
                      <line x1="12" y1="15" x2="12" y2="15" />
                    </svg>
                    <span>{qrLogin.active ? 'Cerrar QR' : 'QR Code'}</span>
                  </button>
                </div>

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
                  <button type="button" className="link-btn" onClick={() => { setShowForgot(true); setForgotEmail(email || ""); setForgotStep("email"); setForgotMsg(""); setForgotError("") }}>
                    Olvidaste tu contrasena?
                  </button>
                </div>

                {formError && <p className="form-error">{formError}</p>}
              </form>

              <div className="divider">
                <span>o</span>
              </div>

              <button
                type="button"
                className="btn-google"
                onClick={handleGoogleSignIn}
                disabled={submitting || googleBusy}
              >
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{googleBusy ? 'Conectando con Google…' : 'Continuar con Google'}</span>
              </button>

              <p className="signup">
                ¿No tenés cuenta?{' '}
                <button type="button" className="link-btn" onClick={() => { setShowRegister(true); setRegEmail(""); setRegPassword(""); setRegNombre(""); setRegError(""); setRegMsg("") }}>
                  Registrate gratis
                </button>
              </p>
            </>
          )}
        </section>

        <aside
          className="qr-side"
          style={{ transform: `translate3d(${mouse.x * 0.3}px, ${mouse.y * 0.3}px, 0)` }}
        >
          {mode === 'entrada' ? (
            <>
              <span className="qr-deco qr-deco-1" aria-hidden="true" />
              <span className="qr-deco qr-deco-2" aria-hidden="true" />
              <span className="qr-deco qr-deco-3" aria-hidden="true" />

              <div className="qr-copy" style={{ textAlign: 'center' }}>
                <h2>Tu entrada</h2>
                <p>Escaneá el código para verificar tu acceso al evento.</p>
              </div>

              <div className={`qr-box glow${qr ? ' strong' : ''}`} style={{ width: 300, height: 300 }}>
                {qr ? (
                  <>
                    <img src={qr} alt="Código QR de tu entrada" />
                    <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                    <span className="qr-scanline" aria-hidden="true" />
                  </>
                ) : (
                  <button className="btn btn-primary" onClick={() => generar()} disabled={busy}>
                    {busy ? 'Generando…' : 'Generar mi entrada'}
                  </button>
                )}
              </div>

              {error && !busy && (
                <p className="form-error" role="alert" style={{ maxWidth: 260, textAlign: 'center', marginTop: 12 }}>
                  {error}
                </p>
              )}

              {qr && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 14 }}>
                  <p
                    style={{
                      fontSize: 12,
                      wordBreak: 'break-all',
                      color: 'var(--text-soft)',
                      maxWidth: 260,
                      textAlign: 'center',
                      margin: 0,
                    }}
                  >
                    {url}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                      type="button"
                      className="btn-glass"
                      style={{ padding: '6px 12px', fontSize: 11.5 }}
                      onClick={() => handleCopy(url)}
                    >
                      {copied ? '¡Copiado!' : 'Copiar enlace'}
                    </button>
                    {entrada?.token && (
                      <button
                        type="button"
                        className="btn-glass"
                        style={{ padding: '6px 12px', fontSize: 11.5 }}
                        onClick={() =>
                          onNavigate
                            ? onNavigate(`/entrada/${entrada.token}`)
                            : window.location.assign(`/entrada/${entrada.token}`)
                        }
                      >
                        Abrir entrada
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-glass"
                      style={{ padding: '6px 12px', fontSize: 11.5 }}
                      onClick={() => generar()}
                      disabled={busy}
                    >
                      Nueva
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : qrLogin.active ? (
            <>
              <span className="qr-deco qr-deco-1" aria-hidden="true" />
              <span className="qr-deco qr-deco-2" aria-hidden="true" />
              <span className="qr-deco qr-deco-3" aria-hidden="true" />

              <div className="qr-copy" style={{ textAlign: 'center' }}>
                <h2>Ingresar con QR</h2>
                <p>
                  Escaneá este código desde tu celular para aprobar el inicio de sesión en esta computadora.
                </p>
              </div>

              <div
                className={`qr-box glow${qrLogin.qr && !isQrLoginExpired ? ' strong' : ''}`}
                style={{ width: 280, height: 280 }}
              >
                {qrLogin.busy && <span style={{ color: '#22302b', fontWeight: 600 }}>Generando QR…</span>}

                {!qrLogin.busy && qrLogin.qr && !isQrLoginExpired && (
                  <>
                    <img src={qrLogin.qr} alt="Código QR para iniciar sesión" />
                    <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                    <span className="qr-scanline" aria-hidden="true" />
                  </>
                )}

                {!qrLogin.busy && isQrLoginExpired && (
                  <div style={{ textAlign: 'center', padding: 12, color: '#22302b' }}>
                    <p style={{ margin: '0 0 10px', fontSize: 13.5, fontWeight: 600 }}>
                      El código QR expiró
                    </p>
                    <button type="button" className="btn btn-primary" onClick={qrLogin.start}>
                      Reintentar QR
                    </button>
                  </div>
                )}
              </div>

              {qrLogin.error && !qrLogin.busy && (
                <p className="form-error" role="alert" style={{ maxWidth: 260, textAlign: 'center', marginTop: 12 }}>
                  {qrLogin.error}
                </p>
              )}

              {qrLogin.session && !isQrLoginExpired && (
                <div style={{ textAlign: 'center', marginTop: 14, display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>
                    Expira en <strong>{formatCountdown(qrLogin.secondsLeft)}</strong> · esperando confirmación…
                  </span>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-glass"
                      style={{ padding: '5px 11px', fontSize: 11 }}
                      onClick={() => handleCopy(qrLogin.approveUrl)}
                    >
                      {copied ? '¡Enlace copiado!' : 'Copiar enlace móvil'}
                    </button>
                    <a
                      href={qrLogin.approveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-glass"
                      style={{ padding: '5px 11px', fontSize: 11, textDecoration: 'none' }}
                    >
                      Simular escaneo ↗
                    </a>
                  </div>
                </div>
              )}
            </>
          ) : (
            regMsg ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 28, fontWeight: 800, textAlign: "center", padding: 24 }}>
                {regMsg}
              </div>
            ) : (
              <>
              <img
                className="panel-image panel-img-a"
                src={PANEL_IMAGE}
                alt="Diseño de pantalla de inicio de sesión"
              />
              <img
                className="panel-image panel-img-b"
                src={PANEL_IMAGE_LUEGO}
                alt="Diseño alternativo de pantalla de inicio de sesión"
              />
              <img
                className="panel-image panel-img-c"
                src={PANEL_IMAGE_TERCERA}
                alt="Diseño alternativo de pantalla de inicio de sesión"
              />
            </>
            )
          )}
        </aside>
      </div>
    {showForgot && (
      <div className="forgot-overlay" onClick={() => setShowForgot(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
        <div className="forgot-modal" onClick={(e) => e.stopPropagation()} style={{ background: 'var(--card-bg, #fff)', padding: 24, borderRadius: 12, width: 360, maxWidth: '90%' }}>
          <h2>Recuperar contrasena</h2>
          {forgotStep === 'email' ? (
            <form onSubmit={async (e) => { e.preventDefault(); setForgotBusy(true); setForgotError(''); setForgotMsg(''); try { await forgotPassword(forgotEmail.trim()); setForgotMsg('Si el email existe, te enviamos un codigo de verificacion.'); setForgotStep('reset') } catch (err) { setForgotError(err.message || 'Error al solicitar recuperacion') } finally { setForgotBusy(false) } }}>
              <label className="field"><span className="field-label">Email</span><input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="tu@email.com" /></label>
              {forgotError && <p className="form-error">{forgotError}</p>}
              {forgotMsg && <p className="form-success">{forgotMsg}</p>}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn btn-primary" type="submit" disabled={forgotBusy}>{forgotBusy ? 'Enviando...' : 'Enviar codigo'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowForgot(false)}>Cancelar</button>
              </div>
            </form>
          ) : forgotStep === 'reset' ? (
            <form onSubmit={async (e) => { e.preventDefault(); setForgotBusy(true); setForgotError(''); setForgotMsg(''); try { await resetPassword(forgotToken.trim(), forgotPasswordValue); setForgotMsg('Contrasena actualizada. Ya puedes iniciar sesion.'); setForgotStep('done') } catch (err) { setForgotError(err.message || 'Error al restablecer') } finally { setForgotBusy(false) } }}>
              <label className="field"><span className="field-label">Codigo / token recibido</span><input type="text" value={forgotToken} onChange={(e) => setForgotToken(e.target.value)} placeholder="codigo de verificacion" /></label>
              <label className="field"><span className="field-label">Nueva contrasena</span><div className="password-input"><input type={showForgotPassword ? 'text' : 'password'} value={forgotPasswordValue} onChange={(e) => setForgotPasswordValue(e.target.value)} placeholder="min 8 caracteres" /><button type="button" className="eye" onClick={() => setShowForgotPassword((v) => !v)}>{showForgotPassword ? 'Ocultar' : 'Ver'}</button></div></label>
              {forgotError && <p className="form-error">{forgotError}</p>}
              {forgotMsg && <p className="form-success">{forgotMsg}</p>}
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn btn-primary" type="submit" disabled={forgotBusy}>{forgotBusy ? 'Guardando...' : 'Cambiar contrasena'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowForgot(false)}>Cerrar</button>
              </div>
            </form>
          ) : (
            <div>
              <p>{forgotMsg}</p>
              <button type="button" className="btn btn-primary" onClick={() => setShowForgot(false)}>Cerrar</button>
            </div>
          )}
        </div>
      </div>
    )}
    </main>
  )
}
