// =============================================================================
// ARCHIVO: frontend/src/hooks/useQrLogin.js
// FUNCION: Hook para iniciar sesion escaneando un QR desde otro dispositivo.
// Crea la sesion temporal en el backend, dibuja el QR y hace polling hasta que se aprueba.
// =============================================================================
import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { createQrLoginSession, pollQrLoginSession } from '../api/client'

// El token viaja en el fragmento (#token=...) del approveUrl.
function extractTokenFromApproveUrl(approveUrl) {
  if (!approveUrl) return ''
  const hashIndex = String(approveUrl).indexOf('#')
  if (hashIndex < 0) return ''
  return new URLSearchParams(String(approveUrl).slice(hashIndex + 1)).get('token') ?? ''
}

export default function useQrLogin({ onApproved } = {}) {
  const [active, setActive] = useState(false)
  const [session, setSession] = useState(null)
  const [qr, setQr] = useState(null)
  const [approveUrl, setApproveUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)

  const onApprovedRef = useRef(onApproved)
  useEffect(() => {
    onApprovedRef.current = onApproved
  }, [onApproved])

  const start = useCallback(async () => {
    setActive(true)
    setBusy(true)
    setError('')
    setQr(null)
    setSession(null)
    setApproveUrl('')
    try {
      const data = await createQrLoginSession()
      const token = extractTokenFromApproveUrl(data.approveUrl)
      if (!data.id || !token) {
        throw new Error('Respuesta inválida del servidor QR')
      }

      // Generamos la URL hacia la vista del frontend (/qr-login/:id?token=...)
      // para que al escanear desde el celular pueda aprobarse con la sesión móvil
      // o iniciando sesión ahí mismo.
      const mobileUrl = `${window.location.origin}/qr-login/${data.id}?token=${encodeURIComponent(token)}`
      const qrDataUrl = await QRCode.toDataURL(mobileUrl, {
        width: 340,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })

      const expiresMs = Date.parse(data.expiresAt)
      const initialSeconds = Number.isFinite(expiresMs)
        ? Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000))
        : 120

      setSession({
        id: data.id,
        token,
        status: data.status || 'pending',
        expiresAt: data.expiresAt,
      })
      setApproveUrl(mobileUrl)
      setQr(qrDataUrl)
      setSecondsLeft(initialSeconds)
    } catch (err) {
      setError(err.message || 'No se pudo iniciar la sesión QR')
    } finally {
      setBusy(false)
    }
  }, [])

  const stop = useCallback(() => {
    setActive(false)
    setSession(null)
    setQr(null)
    setApproveUrl('')
    setError('')
    setSecondsLeft(0)
  }, [])

  // Cuenta regresiva del TTL (2 minutos)
  useEffect(() => {
    if (!active || !session || session.status !== 'pending') return
    const timer = window.setInterval(() => {
      const expiresMs = Date.parse(session.expiresAt)
      if (!Number.isFinite(expiresMs)) return
      const remaining = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining <= 0) {
        setSession((prev) => (prev ? { ...prev, status: 'expired' } : prev))
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [active, session])

  // Polling periódico a GET /api/qr-login/:id?token=...
  useEffect(() => {
    if (!active || !session || session.status !== 'pending') return
    let cancelled = false

    const interval = window.setInterval(async () => {
      try {
        const res = await pollQrLoginSession(session.id, session.token)
        if (cancelled) return
        if (res.status === 'approved' && res.user) {
          setSession((prev) => (prev ? { ...prev, status: 'approved', user: res.user } : prev))
          onApprovedRef.current?.({
            user: res.user,
          })
        } else if (res.status === 'expired') {
          setSession((prev) => (prev ? { ...prev, status: 'expired' } : prev))
        }
      } catch (err) {
        if (cancelled) return
        if (err.status === 404) {
          setSession((prev) => (prev ? { ...prev, status: 'expired' } : prev))
        }
      }
    }, 1800)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [active, session])

  return {
    active,
    session,
    qr,
    approveUrl,
    busy,
    error,
    secondsLeft,
    start,
    stop,
  }
}
