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

export function expirarEntrada(token: string): Entrada | null {
  const entrada = getEntrada(token)
  if (!entrada) return null
  entrada.status = 'expirada'
  entradas.delete(token)
  return entrada
}

export function listEntradas(): Entrada[] {
  sweep()
  return [...entradas.values()].sort((a, b) => b.createdAt - a.createdAt)
}

export function countEntradas(): { total: number; valida: number; usada: number; expirada: number } {
  const all = listEntradas()
  return {
    total: all.length,
    valida: all.filter((e) => e.status === 'valida').length,
    usada: all.filter((e) => e.status === 'usada').length,
    expirada: all.filter((e) => e.status === 'expirada').length,
  }
}