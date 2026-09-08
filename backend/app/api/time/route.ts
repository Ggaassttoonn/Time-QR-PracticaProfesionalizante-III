import { NextResponse } from 'next/server'

export async function GET() {
  const now = new Date()
  return NextResponse.json({
    service: 'time-qr-backend',
    datetime: now.toISOString(),
    timestamp: now.getTime(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
}