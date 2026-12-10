// =============================================================================
// ARCHIVO: backend/src/common/guards/jwt-auth.guard.ts
// FUNCION: Guard de seguridad que protege endpoints privados verificando que la
// peticion incluya un JWT valido (en cookie httpOnly o header Authorization).
// =============================================================================
import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest<TUser = any>(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
  ): TUser {
    if (err || !user) {
      throw new UnauthorizedException('No autenticado');
    }
    const request = context.switchToHttp().getRequest<Request>();
    request.user = user as Express.User;
    return user as TUser;
  }
}
