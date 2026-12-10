// =============================================================================
// ARCHIVO: backend/src/common/guards/roles.guard.ts
// FUNCION: Guard de autorizacion por rol (admin, organizer, staff, participant).
// Comprueba que el usuario autenticado tenga el rol exigido por @Roles(...).
// =============================================================================
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Rol, Usuario } from '../domain.types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<Request & { user: Usuario }>();
    const user = request.user;
    if (!user || !requiredRoles.includes(user.rol)) {
      throw new ForbiddenException('No autorizado');
    }
    return true;
  }
}
