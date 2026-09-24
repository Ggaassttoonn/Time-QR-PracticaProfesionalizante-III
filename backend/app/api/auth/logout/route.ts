import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireAuth, handleApiError } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return handleApiError(async () => {
    await requireAuth(request)
    const cookieStore = await cookies()
    cookieStore.delete('token')
    return NextResponse.json({ ok: true })
  })
}
