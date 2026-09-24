import bcrypt from 'bcryptjs'
import jwt, { SignOptions } from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { findUserById } from './repositories/users'
import { Rol, Usuario, UsuarioPublico } from './types'

const JWT_SECRET: string = process.env.JWT_SECRET ?? ''
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '60m'

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET no esta definido')
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10)
}

export function comparePassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash)
}

export type JwtPayload = {
  sub: string
  email: string
  rol: Rol
  iat: number
  exp: number
}

export function signToken(user: Usuario): string {
  const options: SignOptions = { expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn'] }
  return jwt.sign(
    { sub: user.id, email: user.email, rol: user.rol },
    JWT_SECRET,
    options,
  )
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload
}

export function toPublicUser(user: Usuario): UsuarioPublico {
  return {
    id: user.id,
    email: user.email,
    name: user.nombre,
    rol: user.rol,
  }
}

export async function getCurrentUser(): Promise<Usuario | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('token')?.value
  if (!token) return null
  try {
    const payload = verifyToken(token)
    return findUserById(payload.sub)
  } catch {
    return null
  }
}

export function getBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization')
  if (!auth) return null
  const [scheme, token] = auth.split(' ')
  if (scheme !== 'Bearer' || !token) return null
  return token
}

export async function authenticateRequest(request: Request): Promise<Usuario | null> {
  const token = getBearerToken(request) ?? (await getCurrentUserTokenFromCookies())
  if (!token) return null
  try {
    const payload = verifyToken(token)
    return findUserById(payload.sub)
  } catch {
    return null
  }
}

async function getCurrentUserTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get('token')?.value ?? null
}
