import { Rol, Usuario } from './types'

export const ROLES: Record<string, Rol> = {
  ADMIN: 'admin',
  ORGANIZER: 'organizer',
  STAFF: 'staff',
  PARTICIPANT: 'participant',
} as const

export function hasRole(user: Usuario, ...allowed: Rol[]): boolean {
  return allowed.includes(user.rol)
}

export function isAdmin(user: Usuario): boolean {
  return user.rol === 'admin'
}

export function isOrganizer(user: Usuario): boolean {
  return user.rol === 'organizer'
}

export function isStaff(user: Usuario): boolean {
  return user.rol === 'staff'
}

export function isParticipant(user: Usuario): boolean {
  return user.rol === 'participant'
}

export function canManageEvent(user: Usuario, organizadorId: string): boolean {
  return isAdmin(user) || (isOrganizer(user) && user.id === organizadorId)
}
