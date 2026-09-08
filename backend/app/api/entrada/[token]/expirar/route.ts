import { NextResponse } from 'next/server'
import { expirarEntrada } from '../../_store'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ token: string }> }

export async function POST(req: Request, { params }: Params) {
  const { token } = await params
  const entrada = expirarEntrada(token)
  if (!entrada) {
    return NextResponse.json({ error: 'Entrada no encontrada' }, { status: 404 })
  }
  return NextResponse.json(entrada)
}