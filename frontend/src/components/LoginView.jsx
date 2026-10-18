import { useEffect, useState } from 'react'
import Brand from './Brand'
import useEntradaQr from '../hooks/useEntradaQr'
import Confetti from './Confetti'
import { useMouseParallax } from '../hooks/useParallax'
import './styles/login.css'
import './styles/premium.css'
import './styles/god.css'

const PANEL_IMAGE = '/Diseños/800d96788ee9dcfc25c67c111e366b9a.jpg'
const PANEL_IMAGE_LUEGO = '/Diseños/7fca7a85f67f079845b8b1a9f6e1da6f.jpg'
const PANEL_IMAGE_TERCERA = '/Diseños/ca499ec402a6c13616fced0a69244c5f.jpg'

export default function LoginView({ mode, user, auth, onSubmit, onLogout, onGoDashboard, theme }) {
  const { entrada, url, qr, busy, error, generar } = useEntradaQr()
  const [celebrate, setCelebrate] = useState(false)
  const mouse = useMouseParallax(8)

  useEffect(() => {
    if (qr) {
      // oxlint-disable-next-line react/set-state-in-effect
      setCelebrate(true)
    }
  }, [qr])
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
    submitting,
  } = auth

  return (
    <main className="login-wrap">
      <Confetti active={celebrate} count={110} onDone={() => setCelebrate(false)} />
      <div className="login-card glass" style={{ transform: `perspective(1000px) rotateY(${mouse.x * 0.08}deg) rotateX(${mouse.y * -0.08}deg)` }}>
        <section className="form-side">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <Brand />
            {theme && (
              <button className="theme-toggle" onClick={theme.toggle} aria-label="Cambiar tema" type="button" style={{ flexShrink: 0 }}>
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
          ) : (
            <>
              <form className="login-form" onSubmit={onSubmit} noValidate>
                <div className="login-actions">
                  <button className="btn btn-primary login-action" type="submit" disabled={submitting}>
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

                  <button className="btn btn-qr login-action" type="button">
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
                    <span>QR Code</span>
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
                  <a href="#" onClick={(e) => e.preventDefault()}>
                    ¿Olvidaste tu contraseña?
                  </a>
                </div>

                {formError && <p className="form-error">{formError}</p>}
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
            </>
          )}
        </section>

        <aside className="qr-side" style={{ transform: `translate3d(${mouse.x * 0.3}px, ${mouse.y * 0.3}px, 0)` }}>
          {mode === 'entrada' ? (
            <>
              <span className="qr-deco qr-deco-1" aria-hidden="true" />
              <span className="qr-deco qr-deco-2" aria-hidden="true" />
              <span className="qr-deco qr-deco-3" aria-hidden="true" />

              <div className="qr-copy">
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
                  <button className="btn btn-primary" onClick={generar} disabled={busy}>
                    {busy ? 'Generando…' : 'Generar mi entrada'}
                  </button>
                )}
              </div>

              {error && !busy && (
                <p className="form-error" role="alert" style={{ maxWidth: 260 }}>
                  {error}
                </p>
              )}

              {qr && (
                <p
                  style={{
                    fontSize: 12,
                    wordBreak: 'break-all',
                    color: 'var(--text-soft)',
                    maxWidth: 260,
                  }}
                >
                  {url}
                </p>
              )}
            </>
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
          )}
        </aside>
      </div>
    </main>
  )
}