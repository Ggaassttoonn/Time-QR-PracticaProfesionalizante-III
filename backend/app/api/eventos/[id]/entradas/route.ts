import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { findEventoById } from '@/lib/repositories/eventos'
import { createEntrada } from '@/lib/repositories/entradas'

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

    // Solo participantes pueden ser titulares de entradas.
    // Admin/organizer pueden generar entradas para si mismos; staff no.
    if (user.rol === 'staff') {
      throw new ApiError('No autorizado', 403)
    }

    try {
      const entrada = await createEntrada(id, user.id)
      return NextResponse.json(
        {
          entrada: {
            ...entrada,
            eventName: evento.nombre,
          },
        },
        { status: 201 },
      )
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'AFORO_COMPLETO') {
          throw new ApiError('El evento alcanzo el aforo', 409)
        }
        if (error.message === 'EVENTO_NO_PUBLICADO') {
          throw new ApiError('El evento no esta publicado', 403)
        }
      }
      throw error
    }
  })
}
