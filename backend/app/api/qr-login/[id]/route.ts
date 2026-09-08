import { NextResponse } from 'next/server'
import { getQrSession } from '../_store'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: Request, { params }: Params) {
  const { id } = await params
  const session = getQrSession(id)
  if (!session) {
    return NextResponse.json({ error: 'Sesion no encontrada' }, { status: 404 })
  }
  return NextResponse.json({
    id: session.id,
    status: session.status,
    expiresAt: session.expiresAt,
    user: session.user ?? null,
  })
}