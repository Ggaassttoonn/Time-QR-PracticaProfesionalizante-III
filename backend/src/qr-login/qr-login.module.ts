// =============================================================================
// ARCHIVO: backend/src/qr-login/qr-login.module.ts
// FUNCION: Modulo NestJS de inicio de sesion alternativo escaneando codigo QR.
// =============================================================================
import { Module } from '@nestjs/common';
import { QrLoginService } from './qr-login.service';
import { QrLoginController } from './qr-login.controller';
import { QrLoginRepository } from './qr-login.repository';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [UsersModule, AuthModule],
  providers: [QrLoginService, QrLoginRepository],
  controllers: [QrLoginController],
  exports: [QrLoginService, QrLoginRepository],
})
export class QrLoginModule {}
