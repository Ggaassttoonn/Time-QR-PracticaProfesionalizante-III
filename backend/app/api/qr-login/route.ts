import { NextResponse } from 'next/server'
import { createQrSession } from './_store'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const origin = new URL(request.url).origin
  const session = createQrSession(origin)
  return NextResponse.json(session, { status: 201 })
}