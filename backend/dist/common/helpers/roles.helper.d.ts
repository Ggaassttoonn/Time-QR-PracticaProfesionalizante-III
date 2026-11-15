import { Rol, Usuario } from '../domain.types';
export declare function isAdmin(user: Usuario): boolean;
export declare function isOrganizer(user: Usuario): boolean;
export declare function canManageEvent(user: Usuario, organizadorId: string): boolean;
export declare function hasRole(user: Usuario, ...roles: Rol[]): boolean;
