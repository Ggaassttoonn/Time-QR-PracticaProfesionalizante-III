import { useState } from 'react'
import QRCode from 'qrcode'

export default function useEntradaQr() {
  const [entrada, setEntrada] = useState(null)
  const [url, setUrl] = useState('')
  const [qr, setQr] = useState(null)
  const [busy, setBusy] = useState(false)

  async function generar() {
    setBusy(true)
    setQr(null)
    setUrl('')
    try {
      const res = await fetch('/api/entrada', { method: 'POST' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const entranceUrl = `${window.location.origin}/entrada/${data.token}`
      const qrDataUrl = await QRCode.toDataURL(entranceUrl, {
        width: 340,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })
      setEntrada(data)
      setUrl(entranceUrl)
      setQr(qrDataUrl)
    } catch {
      setUrl('')
      setQr(null)
    } finally {
      setBusy(false)
    }
  }

  return { entrada, url, qr, busy, generar }
}