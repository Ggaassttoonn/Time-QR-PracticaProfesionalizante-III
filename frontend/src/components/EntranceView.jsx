// =============================================================================
// ARCHIVO: frontend/src/components/EntranceView.jsx
// FUNCION: Vista publica/puerta de una entrada (/entrada/:token).
// Muestra el estado del ticket (valida, usada, expirada), su QR, ubicacion del
// evento y los botones de validacion/expiracion para el personal de puerta (staff).
// =============================================================================
import { useEffect, useState } from 'react'
import Confetti from './Confetti'
import { useMouseParallax } from '../hooks/useParallax'
import { renderEntranceQr } from '../hooks/useEntradaQr'
import { fetchEntradaByToken, usarEntrada, expirarEntrada } from '../api/client'
import { eventoMapsQuery } from '../utils/maps'
import { openMapModal } from '../utils/mapModalStore'
import './styles/entrance.css'
import './styles/premium.css'
import './styles/god.css'

const copy = {
  loading: { title: 'Verificando entrada…', dot: 'var(--text-soft)' },
  'no-existe': { title: 'Entrada inválida', dot: 'var(--danger)' },
  'no-autorizado': { title: 'Se requiere acceso de staff', dot: 'var(--danger)' },
  expirada: { title: 'Entrada expirada', dot: 'var(--danger)' },
  usada: { title: 'Esta entrada ya fue usada', dot: '#d98e04' },
  valida: { title: 'Entrada válida', dot: 'var(--ok)' },
  error: { title: 'Sin conexión con el servidor', dot: 'var(--danger)' },
}

export default function EntranceView({ token, theme, user, onNavigate }) {
  const [status, setStatus] = useState('loading')
  const [entrada, setEntrada] = useState(null)
  const [qr, setQr] = useState(null)
  const [entranceUrl, setEntranceUrl] = useState('')
  const [using, setUsing] = useState(false)
  const [expiring, setExpiring] = useState(false)
  const [actionError, setActionError] = useState('')
  const [copied, setCopied] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const mouse = useMouseParallax(10)

  const canValidate =
    user?.rol === 'admin' || user?.rol === 'organizer' || user?.rol === 'staff'
  const canExpire = user?.rol === 'admin' || user?.rol === 'organizer'

  // Carga por token. App remonta este componente al cambiar el token (key),
  // asi que el estado inicial 'loading' siempre corresponde.
  useEffect(() => {
    let alive = true
    fetchEntradaByToken(token)
      .then(async (data) => {
        if (!alive) return
        setEntrada(data)
        setStatus(data.status)
        if (data.status === 'valida') setCelebrate(true)
        const { url, qrDataUrl } = await renderEntranceQr(data.token || token)
        if (!alive) return
        setEntranceUrl(url)
        setQr(qrDataUrl)
      })
      .catch((err) => {
        if (!alive) return
        // 404 = entrada inexistente; 400 = token con formato invalido
        // (ParseUUIDPipe del backend), que tambien es "entrada invalida".
        if (err.status === 404 || err.status === 400) {
          setEntrada(null)
          setStatus('no-existe')
          return
        }
        setStatus('error')
      })
    return () => {
      alive = false
    }
  }, [token])

  async function handleUsar() {
    setUsing(true)
    setActionError('')
    try {
      const data = await usarEntrada(token)
      setEntrada(data)
      setStatus(data.status)
      if (data.status === 'usada') setCelebrate(true)
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setStatus('no-autorizado')
      } else if (err.status === 409) {
        setActionError(err.message || 'No se pudo validar la entrada')
      } else {
        setStatus('error')
      }
    } finally {
      setUsing(false)
    }
  }

  async function handleExpirar() {
    setExpiring(true)
    setActionError('')
    try {
      const data = await expirarEntrada(token)
      setEntrada(data)
      setStatus(data.status)
    } catch (err) {
      setActionError(err.message || 'No se pudo expirar la entrada')
    } finally {
      setExpiring(false)
    }
  }

  async function handleCopy() {
    if (!entranceUrl) return
    try {
      await navigator.clipboard.writeText(entranceUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  function handleDownloadQr() {
    if (!qr) return
    const link = document.createElement('a')
    link.href = qr
    link.download = `entrada-${(entrada?.token || token).slice(0, 8)}.png`
    link.click()
  }

  // Fallback ante estados nuevos del backend que no estén mapeados.
  const current = copy[status] ?? copy.error
  const mapsQuery = eventoMapsQuery({ direccion: entrada?.eventDireccion })
  const mapsLabel = entrada?.eventLugar || ''

  return (
    <main className="welcome glass-welcome">
      <Confetti active={celebrate} count={120} onDone={() => setCelebrate(false)} />
      <div
        className={`welcome-card glass${status === 'valida' ? ' glow' : ''}`}
        style={{
          maxWidth: 460,
          width: '100%',
          transform: `perspective(900px) rotateY(${mouse.x * 0.12}deg) rotateX(${mouse.y * -0.12}deg)`,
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
            background: current.dot,
            color: '#fff',
            boxShadow: status === 'valida' ? '0 0 24px rgba(143,143,143,0.55)' : 'none',
          }}
        >
          {status === 'valida' ? '✓' : '!'}
        </span>
        <h1>{current.title}</h1>
        <p style={{ marginBottom: entrada && mapsLabel ? 6 : 16 }}>
          {entrada ? entrada.eventName : 'Escaneá este código contra una entrada real.'}
        </p>

        {entrada && mapsLabel && (
          <button
            type="button"
            onClick={() => openMapModal(mapsQuery, mapsLabel)}
            className="btn-glass"
            style={{ display: 'inline-block', padding: '6px 14px', fontSize: 12.5, marginBottom: 16, cursor: 'pointer' }}
          >
            📍 {mapsLabel} · Ver mapa
          </button>
        )}

        {entrada && qr && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginBottom: 22 }}>
            <div
              className={`qr-box glow${status === 'valida' ? ' strong' : ''}`}
              style={{
                width: 220,
                height: 220,
                opacity: status === 'valida' ? 1 : 0.55,
              }}
            >
              <img src={qr} alt={`Código QR de la entrada ${entrada.token}`} />
              {status === 'valida' && (
                <>
                  <span className="qr-corners" aria-hidden="true"><span /><span /><span /><span /></span>
                  <span className="qr-scanline" aria-hidden="true" />
                </>
              )}
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-soft)', display: 'grid', gap: 3 }}>
              {entrada.expires_at && (
                <span>
                  Vence: {new Date(entrada.expires_at).toLocaleString('es-AR')}
                </span>
              )}
              {entrada.used_at && (
                <span>
                  Usada: {new Date(entrada.used_at).toLocaleString('es-AR')}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '6px 12px', fontSize: 11.5 }}
                onClick={handleCopy}
              >
                {copied ? '¡Copiado!' : 'Copiar URL'}
              </button>
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '6px 12px', fontSize: 11.5 }}
                onClick={handleDownloadQr}
              >
                Descargar QR
              </button>
            </div>
          </div>
        )}

        {actionError && (
          <p className="form-error" role="alert" style={{ marginBottom: 14 }}>
            {actionError}
          </p>
        )}

        {status === 'valida' && (!user || canValidate) && (
          <button
            className="btn btn-primary"
            onClick={handleUsar}
            disabled={using}
            style={{ width: '100%' }}
          >
            {using ? 'Confirmando…' : 'Marcar como usada'}
          </button>
        )}

        {status === 'valida' && canExpire && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleExpirar}
            disabled={expiring}
            style={{ width: '100%', marginTop: 10 }}
          >
            {expiring ? 'Anulando…' : 'Expirar / Anular entrada'}
          </button>
        )}

        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
          {user && (
            <a
              href="/billetera"
              onClick={(e) => {
                e.preventDefault()
                if (onNavigate) onNavigate('/billetera')
                else window.location.assign('/billetera')
              }}
              style={{ fontSize: 14 }}
            >
              Ir a Mis Tickets
            </a>
          )}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              if (onNavigate) {
                onNavigate(user ? '/dashboard' : '/')
              } else {
                window.history.replaceState(null, '', '/')
                window.location.reload()
              }
            }}
            style={{ fontSize: 14 }}
          >
            {user ? 'Volver al panel' : 'Volver al inicio'}
          </a>
        </div>
      </div>
    </main>
  )
}
