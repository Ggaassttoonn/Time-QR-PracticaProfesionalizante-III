import Brand from './Brand'
import useEntradaQr from '../hooks/useEntradaQr'
import './styles/login.css'

const PANEL_IMAGE = '/Diseños/Captura de pantalla 2026-09-08 192032.png'

export default function LoginView({ mode, user, auth, onSubmit, onLogout }) {
  const { entrada, url, qr, busy, generar } = useEntradaQr()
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
      <div className="login-card">
        <section className="form-side">
          <Brand />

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

              <a className="btn btn-primary" href="/dashboard" style={{ marginTop: 12 }}>
                Panel admin
              </a>
            </>
          ) : (
            <>
              <div className="form-heading">
                <h1>Iniciar sesión</h1>
                <p>Bienvenido de nuevo. Ingresá tus datos para continuar.</p>
              </div>

              <form className="login-form" onSubmit={onSubmit} noValidate>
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
            </>
          )}
        </section>

        <aside className="qr-side">
          {mode === 'entrada' ? (
            <>
              <span className="qr-deco qr-deco-1" aria-hidden="true" />
              <span className="qr-deco qr-deco-2" aria-hidden="true" />
              <span className="qr-deco qr-deco-3" aria-hidden="true" />

              <div className="qr-copy">
                <h2>Tu entrada</h2>
                <p>Escaneá el código para verificar tu acceso al evento.</p>
              </div>

              <div className="qr-box" style={{ width: 300, height: 300 }}>
                {qr ? (
                  <img src={qr} alt="Código QR de tu entrada" />
                ) : (
                  <button className="btn btn-primary" onClick={generar} disabled={busy}>
                    {busy ? 'Generando…' : 'Generar mi entrada'}
                  </button>
                )}
              </div>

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
            <img
              className="panel-image"
              src={PANEL_IMAGE}
              alt="Diseño de pantalla de inicio de sesión"
            />
          )}
        </aside>
      </div>
    </main>
  )
}