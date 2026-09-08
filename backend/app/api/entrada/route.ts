import { NextResponse } from 'next/server'
import { createEntrada } from './_store'

export const dynamic = 'force-dynamic'

export async function POST() {
  const entrada = createEntrada()
  return NextResponse.json({ ...entrada, qrUrl: '' }, { status: 201 })
}