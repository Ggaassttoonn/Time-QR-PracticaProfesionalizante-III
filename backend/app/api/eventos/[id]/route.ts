import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { findEventoById, updateEvento } from '@/lib/repositories/eventos'
import { canManageEvent } from '@/lib/roles'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: Params) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    const { id } = await params
    const evento = await findEventoById(id)
    if (!evento) {
      throw new ApiError('Evento no encontrado', 404)
    }
    if (evento.estado !== 'publicado' && !canManageEvent(user, evento.organizador_id)) {
      throw new ApiError('No autorizado', 403)
    }
    return NextResponse.json({ evento })
  })
}

export async function PATCH(request: Request, { params }: Params) {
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

    let body: {
      nombre?: string
      descripcion?: string
      lugar?: string
      fecha_hora?: string
      aforo?: number
      imagen_url?: string
    }
    try {
      body = await request.json()
    } catch {
      throw new ApiError('Cuerpo invalido', 400)
    }

    const updates: Parameters<typeof updateEvento>[1] = {}
    if (body.nombre !== undefined) updates.nombre = body.nombre
    if (body.descripcion !== undefined) updates.descripcion = body.descripcion
    if (body.lugar !== undefined) updates.lugar = body.lugar
    if (body.fecha_hora !== undefined) {
      const fechaHora = new Date(body.fecha_hora)
      if (Number.isNaN(fechaHora.getTime())) {
        throw new ApiError('fecha_hora invalida', 400)
      }
      updates.fecha_hora = fechaHora
    }
    if (body.aforo !== undefined) {
      if (typeof body.aforo !== 'number' || body.aforo <= 0 || !Number.isInteger(body.aforo)) {
        throw new ApiError('aforo debe ser un entero mayor a 0', 400)
      }
      updates.aforo = body.aforo
    }
    if (body.imagen_url !== undefined) updates.imagen_url = body.imagen_url

    const actualizado = await updateEvento(id, updates)
    return NextResponse.json({ evento: actualizado })
  })
}
