import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const DEMO_PASSWORD = 'timeqr'

export async function POST(request: Request) {
  let body: { email?: string; password?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Cuerpo invalido' }, { status: 400 })
  }

  const email = body.email?.toString().trim().toLowerCase() ?? ''
  const password = body.password?.toString() ?? ''

  if (!email || !password) {
    return NextResponse.json(
      { error: 'Email y contrasena son obligatorios' },
      { status: 400 },
    )
  }

  if (password !== DEMO_PASSWORD) {
    return NextResponse.json(
      { error: 'Contrasena incorrecta' },
      { status: 401 },
    )
  }

  return NextResponse.json({
    user: { email, name: email.split('@')[0] },
  })
}