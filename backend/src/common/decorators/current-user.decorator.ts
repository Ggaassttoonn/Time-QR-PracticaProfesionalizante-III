// =============================================================================
// ARCHIVO: backend/src/common/decorators/current-user.decorator.ts
// FUNCION: Decorador personalizado @CurrentUser() para inyectar en controladores
// el usuario autenticado (request.user) o una propiedad especifica del mismo.
// =============================================================================
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { Usuario } from '../domain.types';

export const CurrentUser = createParamDecorator(
  (data: keyof Usuario | undefined, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user: Usuario }>();
    const user = request.user;
    return data ? (user as unknown as Record<string, unknown>)?.[data] : user;
  },
);
