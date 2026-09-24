import { NextResponse } from 'next/server'
import { requireAuth, handleApiError } from '@/lib/api-helpers'
import { toPublicUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return handleApiError(async () => {
    const user = await requireAuth(request)
    return NextResponse.json({ user: toPublicUser(user) })
  })
}
