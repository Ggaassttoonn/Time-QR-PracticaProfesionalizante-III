// =============================================================================
// ARCHIVO: backend/src/common/decorators/roles.decorator.ts
// FUNCION: Decorador @Roles(...) que adjunta metadatos de roles autorizados a
// rutas o controladores para que RolesGuard los verifique en tiempo de ejecucion.
// =============================================================================
import { SetMetadata } from '@nestjs/common';
import { Rol } from '../domain.types';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
