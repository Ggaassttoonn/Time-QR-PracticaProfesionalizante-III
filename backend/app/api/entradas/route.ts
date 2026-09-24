import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { countEntradasByEvento, listEntradas } from '@/lib/repositories/entradas'
import { findEventoById } from '@/lib/repositories/eventos'
import { canManageEvent, hasRole } from '@/lib/roles'
import { EntradaStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    if (!hasRole(user, 'admin', 'organizer')) {
      throw new ApiError('No autorizado', 403)
    }

    const { searchParams } = new URL(request.url)
    const evento_id = searchParams.get('evento_id') ?? undefined
    const status = searchParams.get('status') as EntradaStatus | null

    if (evento_id) {
      const evento = await findEventoById(evento_id)
      if (!evento) {
        throw new ApiError('Evento no encontrado', 404)
      }
      if (!canManageEvent(user, evento.organizador_id)) {
        throw new ApiError('No autorizado', 403)
      }
    }

    const entradas = await listEntradas({
      evento_id,
      status: status ?? undefined,
    })

    let stats = null
    if (evento_id) {
      stats = await countEntradasByEvento(evento_id)
    }

    return NextResponse.json({ entradas, stats })
  })
}
