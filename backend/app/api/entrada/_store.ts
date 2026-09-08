export type EntradaStatus = 'valida' | 'usada' | 'expirada'

export type Entrada = {
  id: string
  token: string
  status: EntradaStatus
  eventName: string
  createdAt: number
  expiresAt: number
}

const TTL_MS = 24 * 60 * 60 * 1000

const entradas = new Map<string, Entrada>()

function sweep() {
  const now = Date.now()
  for (const [token, entrada] of entradas) {
    if (now > entrada.expiresAt) {
      entrada.status = 'expirada'
      entradas.delete(token)
    }
  }
}

export function createEntrada(): Entrada {
  sweep()
  const now = Date.now()
  const token = crypto.randomUUID()
  const entrada: Entrada = {
    id: crypto.randomUUID(),
    token,
    status: 'valida',
    eventName: 'Concierto demo Time QR',
    createdAt: now,
    expiresAt: now + TTL_MS,
  }
  entradas.set(token, entrada)
  return entrada
}

export function getEntrada(token: string): Entrada | null {
  const entrada = entradas.get(token)
  if (!entrada) return null
  if (entrada.status === 'valida' && Date.now() > entrada.expiresAt) {
    entrada.status = 'expirada'
    entradas.delete(token)
    return entrada
  }
  return entrada
}

export function usarEntrada(token: string): Entrada | null {
  const entrada = getEntrada(token)
  if (!entrada || entrada.status !== 'valida') return entrada
  entrada.status = 'usada'
  return entrada
}