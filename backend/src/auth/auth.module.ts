// =============================================================================
// ARCHIVO: backend/src/auth/auth.module.ts
// FUNCION: Modulo de autenticacion y seguridad (/api/auth).
// Registra Passport JWT, AuthController, AuthService y repositorios de tokens.
// =============================================================================
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { PasswordResetRepository } from './password-reset.repository';
import { RefreshTokenRepository } from './refresh-token.repository';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [PassportModule.register({ defaultStrategy: 'jwt' }), UsersModule],
  providers: [
    AuthService,
    JwtStrategy,
    PasswordResetRepository,
    RefreshTokenRepository,
  ],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
