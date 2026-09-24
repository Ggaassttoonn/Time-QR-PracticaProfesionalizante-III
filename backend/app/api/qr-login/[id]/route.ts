import { NextResponse } from 'next/server'
import { ApiError, handleApiError } from '@/lib/api-helpers'
import { findUserById } from '@/lib/repositories/users'
import { findQrSessionById } from '@/lib/repositories/qr-sessions'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: Request, { params }: Params) {
  return handleApiError(async () => {
    const { id } = await params
    const session = await findQrSessionById(id)
    if (!session) {
      throw new ApiError('Sesion no encontrada', 404)
    }

    const user = session.usuario_id ? await findUserById(session.usuario_id) : null

    return NextResponse.json({
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      user: user
        ? { id: user.id, email: user.email, name: user.nombre, rol: user.rol }
        : null,
    })
  })
}
