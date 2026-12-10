// =============================================================================
// ARCHIVO: backend/src/common/helpers/roles.helper.ts
// FUNCION: Funciones auxiliares de autorizacion por rol y propiedad de eventos
// (isAdmin, isOrganizer, canManageEvent, hasRole).
// =============================================================================
import { Rol, Usuario } from '../domain.types';

export function isAdmin(user: Usuario): boolean {
  return typeof user.esAdmin === 'function'
    ? user.esAdmin()
    : user.rol === 'admin';
}

export function isOrganizer(user: Usuario): boolean {
  return typeof user.esOrganizador === 'function'
    ? user.esOrganizador()
    : user.rol === 'organizer';
}

export function canManageEvent(user: Usuario, organizadorId: string): boolean {
  return typeof user.puedeGestionarEvento === 'function'
    ? user.puedeGestionarEvento(organizadorId)
    : isAdmin(user) || (isOrganizer(user) && user.id === organizadorId);
}

export function hasRole(user: Usuario, ...roles: Rol[]): boolean {
  return typeof user.tieneRol === 'function'
    ? user.tieneRol(...roles)
    : roles.includes(user.rol);
}
