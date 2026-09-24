import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { findEventoById, updateEventoEstado } from '@/lib/repositories/eventos'
import { canManageEvent } from '@/lib/roles'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    const { id } = await params
    const evento = await findEventoById(id)
    if (!evento) {
      throw new ApiError('Evento no encontrado', 404)
    }
    if (!canManageEvent(user, evento.organizador_id)) {
      throw new ApiError('No autorizado', 403)
    }
    if (evento.estado !== 'borrador') {
      throw new ApiError('Solo se puede publicar un evento en borrador', 400)
    }
    const actualizado = await updateEventoEstado(id, 'publicado')
    return NextResponse.json({ evento: actualizado })
  })
}
