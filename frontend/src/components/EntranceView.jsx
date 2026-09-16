import { useCallback, useEffect, useState } from 'react'
import Confetti from './Confetti'
import { useMouseParallax } from '../hooks/useParallax'
import './styles/entrance.css'
import './styles/premium.css'
import './styles/god.css'

const copy = {
  loading: { title: 'Verificando entrada…', dot: 'var(--text-soft)' },
  'no-existe': { title: 'Entrada inválida', dot: 'var(--danger)' },
  expirada: { title: 'Entrada expirada', dot: 'var(--danger)' },
  usada: { title: 'Esta entrada ya fue usada', dot: '#d98e04' },
  valida: { title: 'Entrada válida', dot: 'var(--ok)' },
  error: { title: 'Sin conexión con el servidor', dot: 'var(--danger)' },
}

export default function EntranceView({ token, theme }) {
  const [status, setStatus] = useState('loading')
  const [entrada, setEntrada] = useState(null)
  const [using, setUsing] = useState(false)
  const [celebrate, setCelebrate] = useState(false)
  const mouse = useMouseParallax(10)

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
      if (data.status === 'valida') setCelebrate(true)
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
      if (data.status === 'usada') setCelebrate(true)
    } catch {
      setStatus('error')
    } finally {
      setUsing(false)
    }
  }

  const current = copy[status]

  return (
    <main className="welcome glass-welcome">
      <Confetti active={celebrate} count={120} onDone={() => setCelebrate(false)} />
      <div
        className={`welcome-card glass${status === 'valida' ? ' glow' : ''}`}
        style={{ transform: `perspective(900px) rotateY(${mouse.x * 0.12}deg) rotateX(${mouse.y * -0.12}deg)` }}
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
        <span className="welcome-check" style={{ background: current.dot, color: '#fff', boxShadow: status === 'valida' ? '0 0 24px rgba(143,143,143,0.55)' : 'none' }}>
          {status === 'valida' ? '✓' : '!'}
        </span>
        <h1>{current.title}</h1>
        <p>{entrada ? entrada.eventName : 'Escaneá este código contra una entrada real.'}</p>

        {status === 'valida' && (
          <button
            className="btn btn-primary"
            onClick={handleUsar}
            disabled={using}
            style={{ width: '100%' }}
          >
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