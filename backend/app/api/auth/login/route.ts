import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { ApiError, handleApiError } from '@/lib/api-helpers'
import { comparePassword, signToken, toPublicUser } from '@/lib/auth'
import { findUserByEmail } from '@/lib/repositories/users'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return handleApiError(async () => {
    let body: { email?: string; password?: string }
    try {
      body = await request.json()
    } catch {
      throw new ApiError('Cuerpo invalido', 400)
    }

    const email = body.email?.toString().trim().toLowerCase() ?? ''
    const password = body.password?.toString() ?? ''

    if (!email || !password) {
      throw new ApiError('Email y contrasena son obligatorios', 400)
    }

    const user = await findUserByEmail(email)
    if (!user || !comparePassword(password, user.password_hash)) {
      throw new ApiError('Credenciales invalidas', 401)
    }

    const token = signToken(user)

    const cookieStore = await cookies()
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60,
      path: '/',
    })

    return NextResponse.json({ token, user: toPublicUser(user) })
  })
}
