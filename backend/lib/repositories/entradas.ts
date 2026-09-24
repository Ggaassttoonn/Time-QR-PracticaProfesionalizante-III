import { query, transaction } from '../db'
import { Entrada, EntradaStatus } from '../types'

export async function createEntrada(
  evento_id: string,
  titular_id: string,
  ttlHours = 24,
): Promise<Entrada> {
  return transaction(async (client) => {
    const evento = await client.query(
      'SELECT aforo, estado FROM eventos WHERE id = $1 FOR UPDATE',
      [evento_id],
    )
    if (evento.rows.length === 0) {
      throw new Error('EVENTO_NO_ENCONTRADO')
    }
    if (evento.rows[0].estado !== 'publicado') {
      throw new Error('EVENTO_NO_PUBLICADO')
    }

    const aforo = evento.rows[0].aforo as number
    const countResult = await client.query(
      'SELECT COUNT(*)::int AS emitidas FROM entradas WHERE evento_id = $1',
      [evento_id],
    )
    const emitidas = countResult.rows[0].emitidas as number
    if (emitidas >= aforo) {
      throw new Error('AFORO_COMPLETO')
    }

    const result = await client.query<Entrada>(
      `INSERT INTO entradas (token, evento_id, titular_id, expires_at)
       VALUES (gen_random_uuid(), $1, $2, NOW() + ($3 * interval '1 hour'))
       RETURNING *`,
      [evento_id, titular_id, ttlHours],
    )
    return result.rows[0]
  })
}

export async function findEntradaByToken(token: string): Promise<Entrada | null> {
  const result = await query<Entrada>('SELECT * FROM entradas WHERE token = $1', [token])
  return result.rows[0] ?? null
}

export async function findEntradaById(id: string): Promise<Entrada | null> {
  const result = await query<Entrada>('SELECT * FROM entradas WHERE id = $1', [id])
  return result.rows[0] ?? null
}

export async function listEntradas(filters: {
  evento_id?: string
  titular_id?: string
  status?: EntradaStatus
} = {}): Promise<Entrada[]> {
  const conditions: string[] = []
  const values: unknown[] = []

  if (filters.evento_id) {
    values.push(filters.evento_id)
    conditions.push(`evento_id = $${values.length}`)
  }
  if (filters.titular_id) {
    values.push(filters.titular_id)
    conditions.push(`titular_id = $${values.length}`)
  }
  if (filters.status) {
    values.push(filters.status)
    conditions.push(`status = $${values.length}`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await query<Entrada>(
    `SELECT * FROM entradas ${whereClause} ORDER BY created_at DESC`,
    values,
  )
  return result.rows
}

export async function countEntradasByEvento(evento_id: string): Promise<{
  emitidas: number
  validas: number
  usadas: number
  expiradas: number
}> {
  const result = await query<
    { emitidas: number; validas: number; usadas: number; expiradas: number }
  >(
    `SELECT
       COUNT(*)::int AS emitidas,
       COUNT(*) FILTER (WHERE status = 'valida')::int AS validas,
       COUNT(*) FILTER (WHERE status = 'usada')::int AS usadas,
       COUNT(*) FILTER (WHERE status = 'expirada')::int AS expiradas
     FROM entradas WHERE evento_id = $1`,
    [evento_id],
  )
  return result.rows[0]
}

export async function marcarEntradaUsada(
  id: string,
  operador_id: string,
): Promise<{ entrada: Entrada; yaEstabaUsada: boolean }> {
  return transaction(async (client) => {
    const entradaRes = await client.query<Entrada>(
      'SELECT * FROM entradas WHERE id = $1 FOR UPDATE',
      [id],
    )
    if (entradaRes.rows.length === 0) {
      throw new Error('ENTRADA_NO_ENCONTRADA')
    }
    const entrada = entradaRes.rows[0]

    if (entrada.status === 'usada') {
      await client.query(
        `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'usada', 'La entrada ya habia sido usada')`,
        [entrada.id, entrada.evento_id, operador_id],
      )
      return { entrada, yaEstabaUsada: true }
    }

    if (entrada.status === 'expirada' || new Date() > new Date(entrada.expires_at)) {
      if (entrada.status !== 'expirada') {
        await client.query(
          `UPDATE entradas SET status = 'expirada' WHERE id = $1`,
          [id],
        )
        entrada.status = 'expirada'
      }
      await client.query(
        `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
         VALUES ($1, $2, $3, 'expirada', 'La entrada esta expirada')`,
        [entrada.id, entrada.evento_id, operador_id],
      )
      return { entrada, yaEstabaUsada: false }
    }

    const updateRes = await client.query<Entrada>(
      `UPDATE entradas SET status = 'usada', used_at = NOW() WHERE id = $1 RETURNING *`,
      [id],
    )
    const updated = updateRes.rows[0]

    await client.query(
      `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
       VALUES ($1, $2, $3, 'aceptada', 'Acceso aceptado')`,
      [updated.id, updated.evento_id, operador_id],
    )

    return { entrada: updated, yaEstabaUsada: false }
  })
}

export async function expirarEntrada(id: string, operador_id: string): Promise<Entrada> {
  return transaction(async (client) => {
    const entradaRes = await client.query<Entrada>(
      'SELECT * FROM entradas WHERE id = $1 FOR UPDATE',
      [id],
    )
    if (entradaRes.rows.length === 0) {
      throw new Error('ENTRADA_NO_ENCONTRADA')
    }
    const updateRes = await client.query<Entrada>(
      `UPDATE entradas SET status = 'expirada' WHERE id = $1 RETURNING *`,
      [id],
    )
    const updated = updateRes.rows[0]

    await client.query(
      `INSERT INTO accesos (entrada_id, evento_id, operador_id, resultado, detalle)
       VALUES ($1, $2, $3, 'expirada', 'Expiracion manual')`,
      [updated.id, updated.evento_id, operador_id],
    )

    return updated
  })
}
