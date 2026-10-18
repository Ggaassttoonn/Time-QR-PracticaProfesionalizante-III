import { useState } from 'react'
import QRCode from 'qrcode'
import { listEventos, createEntrada } from '../api/client'

export default function useEntradaQr() {
  const [entrada, setEntrada] = useState(null)
  const [url, setUrl] = useState('')
  const [qr, setQr] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function generar() {
    setBusy(true)
    setError('')
    setQr(null)
    setUrl('')
    try {
      // La API real emite entradas contra un evento publicado
      // (POST /eventos/:id/entradas), no contra un endpoint libre.
      const { eventos } = await listEventos()
      const evento = (eventos ?? []).find((ev) => ev.estado === 'publicado')
      if (!evento) {
        throw new Error('No hay eventos publicados para generar una entrada')
      }
      const { entrada: nueva } = await createEntrada(evento.id)
      const entranceUrl = `${window.location.origin}/entrada/${nueva.token}`
      const qrDataUrl = await QRCode.toDataURL(entranceUrl, {
        width: 340,
        margin: 1,
        color: { dark: '#1f4638', light: '#ffffff' },
      })
      setEntrada(nueva)
      setUrl(entranceUrl)
      setQr(qrDataUrl)
    } catch (err) {
      setError(err.message || 'No se pudo generar la entrada')
      setEntrada(null)
      setUrl('')
      setQr(null)
    } finally {
      setBusy(false)
    }
  }

  return { entrada, url, qr, busy, error, generar }
}
