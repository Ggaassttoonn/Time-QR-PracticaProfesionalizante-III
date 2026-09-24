import { NextResponse } from 'next/server'
import { ApiError, handleApiError, requireAuth } from '@/lib/api-helpers'
import { listEventos } from '@/lib/repositories/eventos'
import { EventoEstado } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    const { searchParams } = new URL(request.url)
    const estado = searchParams.get('estado') as EventoEstado | null

    if (estado && !['borrador', 'publicado', 'cancelado'].includes(estado)) {
      throw new ApiError('Estado invalido', 400)
    }

    const eventos = await listEventos({
      rol: user.rol,
      organizador_id: user.id,
      estado: estado ?? undefined,
    })

    return NextResponse.json({ eventos })
  })
}

export async function POST(request: Request) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    if (user.rol !== 'admin' && user.rol !== 'organizer') {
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

    if (!body.nombre || !body.lugar || !body.fecha_hora || body.aforo === undefined) {
      throw new ApiError('nombre, lugar, fecha_hora y aforo son obligatorios', 400)
    }

    const fechaHora = new Date(body.fecha_hora)
    if (Number.isNaN(fechaHora.getTime())) {
      throw new ApiError('fecha_hora invalida', 400)
    }
    if (fechaHora <= new Date()) {
      throw new ApiError('La fecha y hora deben ser futuras', 400)
    }
    if (typeof body.aforo !== 'number' || body.aforo <= 0 || !Number.isInteger(body.aforo)) {
      throw new ApiError('aforo debe ser un entero mayor a 0', 400)
    }

    const { createEvento } = await import('../../../lib/repositories/eventos')
    const nuevo = await createEvento({
      organizador_id: user.id,
      nombre: body.nombre,
      descripcion: body.descripcion,
      lugar: body.lugar,
      fecha_hora: fechaHora,
      aforo: body.aforo,
      imagen_url: body.imagen_url,
    })

    return NextResponse.json({ evento: nuevo }, { status: 201 })
  })
}
