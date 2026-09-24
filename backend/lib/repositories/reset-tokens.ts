import { query } from '../db'

export async function createResetToken(usuario_id: string, token: string, ttlMinutes = 30): Promise<void> {
  await query(
    `INSERT INTO tokens_recuperacion (usuario_id, token, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '${ttlMinutes} minutes')`,
    [usuario_id, token],
  )
}

export async function findValidResetToken(token: string): Promise<{ usuario_id: string } | null> {
  const result = await query<{ usuario_id: string }>(
    `SELECT usuario_id FROM tokens_recuperacion
     WHERE token = $1 AND usado = false AND expires_at > NOW()`,
    [token],
  )
  return result.rows[0] ?? null
}

export async function markResetTokenUsed(token: string): Promise<void> {
  await query(
    `UPDATE tokens_recuperacion SET usado = true WHERE token = $1`,
    [token],
  )
}
