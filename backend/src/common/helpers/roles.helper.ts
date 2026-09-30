import { Rol, Usuario } from '../domain.types';

export function isAdmin(user: Usuario): boolean {
  return user.rol === 'admin';
}

export function isOrganizer(user: Usuario): boolean {
  return user.rol === 'organizer';
}

export function canManageEvent(user: Usuario, organizadorId: string): boolean {
  return isAdmin(user) || (isOrganizer(user) && user.id === organizadorId);
}

export function hasRole(user: Usuario, ...roles: Rol[]): boolean {
  return roles.includes(user.rol);
}
