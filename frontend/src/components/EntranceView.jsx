import { useCallback, useEffect, useState } from 'react'
import './styles/entrance.css'

const copy = {
  loading: { title: 'Verificando entrada…', dot: 'var(--text-soft)' },
  'no-existe': { title: 'Entrada inválida', dot: 'var(--danger)' },
  expirada: { title: 'Entrada expirada', dot: 'var(--danger)' },
  usada: { title: 'Esta entrada ya fue usada', dot: '#d98e04' },
  valida: { title: 'Entrada válida', dot: 'var(--ok)' },
  error: { title: 'Sin conexión con el servidor', dot: 'var(--danger)' },
}

export default function EntranceView({ token }) {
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

  const current = copy[status]

  return (
    <main className="welcome">
      <div className="welcome-card">
        <span className="welcome-check" style={{ background: current.dot, color: '#fff' }}>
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