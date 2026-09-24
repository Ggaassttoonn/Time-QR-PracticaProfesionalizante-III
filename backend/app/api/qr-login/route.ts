import { NextResponse } from 'next/server'
import { handleApiError } from '@/lib/api-helpers'
import { createQrSession } from '@/lib/repositories/qr-sessions'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return handleApiError(async () => {
    const origin = new URL(request.url).origin
    const session = await createQrSession()
    return NextResponse.json(
      {
        id: session.id,
        status: session.status,
        expiresAt: session.expires_at.toISOString(),
        approveUrl: `${origin}/api/qr-login/${session.id}/approve?token=${session.token}`,
      },
      { status: 201 },
    )
  })
}
