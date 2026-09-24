import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { ApiError, handleApiError } from '@/lib/api-helpers'
import { hashPassword, signToken, toPublicUser } from '@/lib/auth'
import { findUserByEmail, createUser } from '@/lib/repositories/users'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return handleApiError(async () => {
    let body: { email?: string; password?: string; nombre?: string }
    try {
      body = await request.json()
    } catch {
      throw new ApiError('Cuerpo invalido', 400)
    }

    const email = body.email?.toString().trim().toLowerCase() ?? ''
    const password = body.password?.toString() ?? ''
    const nombre = body.nombre?.toString().trim() || email.split('@')[0]

    if (!email || !password) {
      throw new ApiError('Email y contrasena son obligatorios', 400)
    }
    if (password.length < 8) {
      throw new ApiError('La contrasena debe tener al menos 8 caracteres', 400)
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError('Email invalido', 400)
    }

    const existing = await findUserByEmail(email)
    if (existing) {
      throw new ApiError('El email ya esta registrado', 409)
    }

    const user = await createUser(email, hashPassword(password), nombre, 'participant')
    const token = signToken(user)

    const cookieStore = await cookies()
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60,
      path: '/',
    })

    return NextResponse.json({ token, user: toPublicUser(user) }, { status: 201 })
  })
}
