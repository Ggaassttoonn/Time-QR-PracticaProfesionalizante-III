import { NextResponse } from 'next/server'
import { ApiError, handleApiError } from '@/lib/api-helpers'
import { findEntradaByToken } from '@/lib/repositories/entradas'
import { findEventoById } from '@/lib/repositories/eventos'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ token: string }> }

export async function GET(req: Request, { params }: Params) {
  return handleApiError(async () => {
    const { token } = await params
    const entrada = await findEntradaByToken(token)
    if (!entrada) {
      throw new ApiError('Entrada no encontrada', 404)
    }
    const evento = await findEventoById(entrada.evento_id)
    return NextResponse.json({ ...entrada, eventName: evento?.nombre ?? '' })
  })
}
