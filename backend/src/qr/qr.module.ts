// =============================================================================
// ARCHIVO: backend/src/qr/qr.module.ts
// FUNCION: Modulo global de generacion, verificacion y escaneo unificado de QR.
// =============================================================================
import { Global, Module } from '@nestjs/common';
import { QrService } from './qr.service';
import { QrController } from './qr.controller';
import { EntradasModule } from '../entradas/entradas.module';
import { EstacionamientosModule } from '../estacionamientos/estacionamientos.module';
import { CateringModule } from '../catering/catering.module';
import { EventosModule } from '../eventos/eventos.module';
import { QrLoginModule } from '../qr-login/qr-login.module';
import { PagosModule } from '../pagos/pagos.module';

@Global()
@Module({
  imports: [
    EntradasModule,
    EstacionamientosModule,
    CateringModule,
    EventosModule,
    QrLoginModule,
    PagosModule,
  ],
  providers: [QrService],
  controllers: [QrController],
  exports: [QrService],
})
export class QrModule {}
