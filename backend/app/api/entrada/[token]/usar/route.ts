import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { findEntradaByToken, marcarEntradaUsada } from '@/lib/repositories/entradas'
import { findEventoById } from '@/lib/repositories/eventos'
import { hasRole } from '@/lib/roles'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ token: string }> }

export async function POST(req: Request, { params }: Params) {
  return handleApiError(async () => {
    const user = await requireAuth(req)
    if (!hasRole(user, 'admin', 'organizer', 'staff')) {
      throw new ApiError('No autorizado', 403)
    }

    const { token } = await params
    const entrada = await findEntradaByToken(token)
    if (!entrada) {
      throw new ApiError('Entrada no encontrada', 404)
    }

    const { entrada: actualizada } = await marcarEntradaUsada(entrada.id, user.id)
    const evento = await findEventoById(actualizada.evento_id)

    return NextResponse.json({ ...actualizada, eventName: evento?.nombre ?? '' })
  })
}
