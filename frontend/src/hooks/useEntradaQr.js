// =============================================================================
// ARCHIVO: frontend/src/hooks/useEntradaQr.js
// FUNCION: Hook y helper para emitir entradas de eventos publicados y renderizar
// la imagen DataURL del codigo QR que apunta a /entrada/:token.
// =============================================================================
import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { listEventos, createEntrada } from '../api/client'

export async function renderEntranceQr(tokenOrUrl, width = 340) {
  const url = tokenOrUrl.startsWith('http')
    ? tokenOrUrl
    : `${window.location.origin}/entrada/${tokenOrUrl}`
  const qrDataUrl = await QRCode.toDataURL(url, {
    width,
    margin: 1,
    color: { dark: '#1f4638', light: '#ffffff' },
  })
  return { url, qrDataUrl }
}

export default function useEntradaQr({ habilitado = true } = {}) {
  const [eventos, setEventos] = useState([])
  const [selectedEventoId, setSelectedEventoId] = useState('')
  const [entrada, setEntrada] = useState(null)
  const [url, setUrl] = useState('')
  const [qr, setQr] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const cargarEventos = useCallback(async () => {
    try {
      const { eventos: lista } = await listEventos()
      const publicados = (lista ?? []).filter((ev) => ev.estado === 'publicado')
      setEventos(publicados)
      setSelectedEventoId((prev) => {
        if (prev && publicados.some((ev) => ev.id === prev)) return prev
        return publicados[0]?.id ?? ''
      })
      return publicados
    } catch {
      return []
    }
  }, [])

  // Carga inicial (solo con sesion: sin ella la API responde 401 y la consola
  // del visitante muestra un error que no corresponde a nada que vea).
  useEffect(() => {
    if (!habilitado) return
    let alive = true
    listEventos()
      .then(({ eventos: lista }) => {
        if (!alive) return
        const publicados = (lista ?? []).filter((ev) => ev.estado === 'publicado')
        setEventos(publicados)
        setSelectedEventoId((prev) => {
          if (prev && publicados.some((ev) => ev.id === prev)) return prev
          return publicados[0]?.id ?? ''
        })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [habilitado])

  async function generar(eventoIdParam) {
    setBusy(true)
    setError('')
    setQr(null)
    setUrl('')
    try {
      let targetId =
        typeof eventoIdParam === 'string' && eventoIdParam ? eventoIdParam : selectedEventoId

      if (!targetId) {
        const publicados = await cargarEventos()
        targetId = publicados[0]?.id ?? ''
      }
      if (!targetId) {
        throw new Error('No hay eventos publicados para generar una entrada')
      }

      const { entrada: nueva } = await createEntrada(targetId)
      const { url: entranceUrl, qrDataUrl } = await renderEntranceQr(nueva.token)
      setEntrada(nueva)
      setUrl(entranceUrl)
      setQr(qrDataUrl)
      return { entrada: nueva, url: entranceUrl, qr: qrDataUrl }
    } catch (err) {
      setError(err.message || 'No se pudo generar la entrada')
      setEntrada(null)
      setUrl('')
      setQr(null)
      return null
    } finally {
      setBusy(false)
    }
  }

  return {
    eventos,
    selectedEventoId,
    setSelectedEventoId,
    cargarEventos,
    entrada,
    url,
    qr,
    busy,
    error,
    generar,
  }
}
