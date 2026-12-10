// =============================================================================
// ARCHIVO: backend/src/auth/jwt.strategy.ts
// FUNCION: Estrategia Passport JWT para autenticar peticiones HTTP.
// Extrae el token desde la cookie httpOnly "token" (o header Bearer) y carga el usuario.
// =============================================================================
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { JwtPayload } from '../common/domain.types';
import { UsersRepository } from '../users/users.repository';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersRepository: UsersRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          const cookies = req?.cookies as Record<string, unknown> | undefined;
          const token = cookies?.token;
          return typeof token === 'string' ? token : null;
        },
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.usersRepository.findById(payload.sub);
    // Baja logica: un usuario desactivado pierde el acceso aunque todavia
    // tenga un JWT sin vencer (el repositorio ya filtra por activo).
    if (!user || user.activo === false) {
      throw new UnauthorizedException('Usuario no encontrado');
    }
    return user;
  }
}
