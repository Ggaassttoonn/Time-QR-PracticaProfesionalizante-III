import { NextResponse } from 'next/server'
import { countEntradas, listEntradas } from '../entrada/_store'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    entradas: listEntradas(),
    stats: countEntradas(),
  })
}