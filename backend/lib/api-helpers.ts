import { NextResponse } from 'next/server'
import { authenticateRequest } from './auth'
import { hasRole } from './roles'
import { Rol, Usuario } from './types'

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

export async function requireAuth(request: Request): Promise<Usuario> {
  const user = await authenticateRequest(request)
  if (!user) {
    throw new ApiError('No autenticado', 401)
  }
  return user
}

export function requireRole(user: Usuario, ...roles: Rol[]): void {
  if (!hasRole(user, ...roles)) {
    throw new ApiError('No autorizado', 403)
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

export async function handleApiError(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler()
  } catch (error) {
    if (error instanceof ApiError) {
      return errorResponse(error.message, error.status)
    }
    console.error(error)
    return errorResponse('Error interno del servidor', 500)
  }
}
