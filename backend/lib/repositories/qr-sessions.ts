import { query } from '../db'
import { SesionQr } from '../types'

const TTL_MINUTES = 2

export async function createQrSession(): Promise<SesionQr> {
  const result = await query<SesionQr>(
    `INSERT INTO sesiones_qr (token, expires_at)
     VALUES (gen_random_uuid(), NOW() + ($1 * interval '1 minute'))
     RETURNING *`,
    [TTL_MINUTES],
  )
  return result.rows[0]
}

export async function findQrSessionById(id: string): Promise<SesionQr | null> {
  const result = await query<SesionQr>(
    `SELECT * FROM sesiones_qr WHERE id = $1`,
    [id],
  )
  const session = result.rows[0]
  if (!session) return null
  if (session.status === 'pending' && new Date() > new Date(session.expires_at)) {
    await query(`UPDATE sesiones_qr SET status = 'expired' WHERE id = $1`, [id])
    return { ...session, status: 'expired' }
  }
  return session
}

export async function approveQrSession(
  id: string,
  token: string,
  usuario_id: string,
): Promise<SesionQr | null> {
  const result = await query<SesionQr>(
    `UPDATE sesiones_qr
     SET status = 'approved', usuario_id = $1
     WHERE id = $2 AND token = $3 AND status = 'pending' AND expires_at > NOW()
     RETURNING *`,
    [usuario_id, id, token],
  )
  return result.rows[0] ?? null
}
