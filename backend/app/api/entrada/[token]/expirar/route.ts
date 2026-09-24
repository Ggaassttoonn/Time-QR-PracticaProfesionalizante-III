import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { findEntradaByToken, expirarEntrada } from '@/lib/repositories/entradas'
import { findEventoById } from '@/lib/repositories/eventos'
import { canManageEvent, hasRole } from '@/lib/roles'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ token: string }> }

export async function POST(req: Request, { params }: Params) {
  return handleApiError(async () => {
    const user = await requireAuth(req)
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ApiError('No autorizado', 403)
    }

    const { token } = await params
    const entrada = await findEntradaByToken(token)
    if (!entrada) {
      throw new ApiError('Entrada no encontrada', 404)
    }

    const evento = await findEventoById(entrada.evento_id)
    if (!evento) {
      throw new ApiError('Evento no encontrado', 404)
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ApiError('No autorizado', 403)
    }

    const actualizada = await expirarEntrada(entrada.id, user.id)
    return NextResponse.json({ ...actualizada, eventName: evento.nombre })
  })
}
