export type QrSessionStatus = 'pending' | 'approved' | 'expired'

export type QrSession = {
  id: string
  token: string
  status: QrSessionStatus
  createdAt: number
  expiresAt: number
  user?: { email: string }
}

const SESSION_TTL_MS = 2 * 60 * 1000

const sessions = new Map<string, QrSession>()

function sweep() {
  const now = Date.now()
  for (const [id, session] of sessions) {
    if (now > session.expiresAt) {
      session.status = 'expired'
      sessions.delete(id)
    }
  }
}

export function createQrSession(origin: string): QrSession & { approveUrl: string } {
  sweep()
  const now = Date.now()
  const session: QrSession = {
    id: crypto.randomUUID(),
    token: crypto.randomUUID(),
    status: 'pending',
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  }
  sessions.set(session.id, session)
  return {
    ...session,
    approveUrl: `${origin}/api/qr-login/${session.id}/approve?token=${session.token}`,
  }
}

export function getQrSession(id: string): QrSession | null {
  const session = sessions.get(id)
  if (!session) return null
  if (session.status === 'pending' && Date.now() > session.expiresAt) {
    session.status = 'expired'
    sessions.delete(id)
    return session
  }
  return session
}

export function approveQrSession(id: string, token: string): QrSession | null {
  const session = getQrSession(id)
  if (!session || session.token !== token) return null
  if (session.status !== 'pending') return session
  session.status = 'approved'
  session.user = { email: `usuario@timeqr.app` }
  return session
}