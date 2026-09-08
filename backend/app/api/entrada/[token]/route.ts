import { NextResponse } from 'next/server'
import { getEntrada } from '../_store'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ token: string }> }

export async function GET(req: Request, { params }: Params) {
  const { token } = await params
  const entrada = getEntrada(token)
  if (!entrada) {
    return NextResponse.json({ error: 'Entrada no encontrada' }, { status: 404 })
  }
  return NextResponse.json(entrada)
}