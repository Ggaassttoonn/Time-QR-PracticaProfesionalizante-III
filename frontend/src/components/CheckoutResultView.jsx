// =============================================================================
// ARCHIVO: frontend/src/components/CheckoutResultView.jsx
// FUNCION: Vista de resultado tras pagar en Mercado Pago (/checkout/success|failure|pending).
// Verifica el estado real del pago con el backend y muestra la entrada/QR emitida.
// =============================================================================
import { useEffect, useRef, useState } from 'react'
import { obtenerPago } from '../api/client'
import { renderEntranceQr } from '../hooks/useEntradaQr'

const POLL_INTERVAL_MS = 2500
const MAX_ATTEMPTS = 20

function getQueryParam(name) {
  try {
    return new URLSearchParams(window.location.search).get(name)
  } catch {
    return null
  }
}

/**
 * Pagina de retorno de Mercado Pago (/checkout/success|failure|pending).
 * El webhook puede tardar o no ser alcanzable en desarrollo local, asi que
 * esta vista resuelve el estado del pago por polling contra el backend
 * (que a su vez verifica directamente con la API de Mercado Pago).
 */
export default function CheckoutResultView({ status, onNavigate }) {
  const [pago, setPago] = useState(null)
  const [entrada, setEntrada] = useState(null)
  const [qr, setQr] = useState(null)
  const [error, setError] = useState('')
  const [exhausted, setExhausted] = useState(() => !getQueryParam('pagoId'))
  const attemptsRef = useRef(0)
  const pagoId = getQueryParam('pagoId')

  useEffect(() => {
    if (!pagoId) {
      return
    }
    let cancelled = false
    let timer = null

    const tick = async () => {
      try {
        const data = await obtenerPago(pagoId)
        if (cancelled) return
        setPago(data.pago)
        if (data.entrada) {
          setEntrada(data.entrada)
          const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token)
          if (!cancelled) setQr({ url, qr: qrDataUrl })
        }
        if (data.pago?.estado === 'pendiente') {
          attemptsRef.current += 1
          if (attemptsRef.current >= MAX_ATTEMPTS) {
            setExhausted(true)
            return
          }
          timer = window.setTimeout(tick, POLL_INTERVAL_MS)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'No se pudo consultar el estado del pago')
          setExhausted(true)
        }
      }
    }

    tick()
    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [pagoId])

  const goTo = (path) => {
    if (onNavigate) onNavigate(path)
    else window.location.assign(path)
  }

  let body
  if (!pagoId) {
    body = (
      <>
        <h1 style={styles.title}>
          {status === 'success' ? 'Pago recibido' : status === 'pending' ? 'Pago pendiente' : 'Pago no completado'}
        </h1>
        <p style={styles.text}>
          No encontramos la referencia del pago. Revisá Mis Tickets para confirmar si tu entrada fue emitida.
        </p>
        <button style={styles.btn} onClick={() => goTo('/billetera')}>Ir a Mis Tickets</button>
      </>
    )
  } else if (error) {
    body = (
      <>
        <h1 style={styles.title}>No pudimos verificar el pago</h1>
        <p style={styles.text}>{error}</p>
        <button style={styles.btn} onClick={() => goTo('/billetera')}>Ir a Mis Tickets</button>
      </>
    )
  } else if (pago?.estado === 'aprobado') {
    body = (
      <>
        <h1 style={styles.title}>★ Pago aprobado ★</h1>
        <p style={styles.text}>Tu entrada ya está disponible.</p>
        {qr && <img src={qr.qr} alt="Código QR de la entrada" style={styles.qr} />}
        <button
          style={styles.btn}
          onClick={() => goTo(entrada?.token ? `/entrada/${entrada.token}` : '/billetera')}
        >
          Ver mi entrada
        </button>
      </>
    )
  } else if (pago?.estado === 'rechazado') {
    body = (
      <>
        <h1 style={styles.title}>Pago rechazado</h1>
        <p style={styles.text}>{pago.detalle || 'El pago no pudo completarse. Podés intentarlo nuevamente.'}</p>
        <button style={styles.btn} onClick={() => goTo('/dashboard')}>Volver a eventos</button>
      </>
    )
  } else if (exhausted) {
    body = (
      <>
        <h1 style={styles.title}>Pago en proceso</h1>
        <p style={styles.text}>
          Mercado Pago todavía está confirmando tu pago. En unos minutos vas a ver tu entrada en Mis Tickets.
        </p>
        <button style={styles.btn} onClick={() => goTo('/billetera')}>Ir a Mis Tickets</button>
      </>
    )
  } else {
    body = (
      <>
        <h1 style={styles.title}>Confirmando tu pago…</h1>
        <p style={styles.text}>Esto puede tardar unos segundos.</p>
        <span style={styles.spinner} aria-hidden="true" />
      </>
    )
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.card}>{body}</div>
    </div>
  )
}

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0d0d0d',
    padding: 16,
  },
  card: {
    background: '#161616',
    border: '1px solid #262626',
    borderRadius: 24,
    padding: '32px 28px',
    maxWidth: 380,
    width: '100%',
    textAlign: 'center',
    color: '#fff',
  },
  title: { fontSize: 20, fontWeight: 700, marginBottom: 12 },
  text: { fontSize: 14, color: '#b8b8b8', marginBottom: 20, lineHeight: 1.5 },
  qr: { width: 160, height: 160, borderRadius: 12, background: '#fff', padding: 8, marginBottom: 20 },
  btn: {
    width: '100%',
    background: '#ffffff',
    color: '#000',
    border: 'none',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  spinner: {
    display: 'inline-block',
    width: 28,
    height: 28,
    border: '3px solid #333',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'checkout-spin 0.8s linear infinite',
  },
}

if (typeof document !== 'undefined' && !document.getElementById('checkout-result-spin-kf')) {
  const style = document.createElement('style')
  style.id = 'checkout-result-spin-kf'
  style.textContent = '@keyframes checkout-spin { to { transform: rotate(360deg); } }'
  document.head.appendChild(style)
}
