// =============================================================================
// ARCHIVO: backend/src/app.module.ts
// FUNCION: Modulo raiz de NestJS. Conecta todos los modulos funcionales del
// sistema (base de datos, auth, usuarios, eventos, entradas, pagos, QR, etc.)
// y carga las variables de entorno (.env.local / .env) de forma global.
// =============================================================================
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { EventosModule } from './eventos/eventos.module';
import { EntradasModule } from './entradas/entradas.module';
import { CateringModule } from './catering/catering.module';
import { EstacionamientosModule } from './estacionamientos/estacionamientos.module';
import { QrLoginModule } from './qr-login/qr-login.module';
import { QrModule } from './qr/qr.module';
import { TimeModule } from './time/time.module';
import { StatsModule } from './stats/stats.module';
import { PagosModule } from './pagos/pagos.module';
import { BilleteraModule } from './billetera/billetera.module';
import { GeoModule } from './geo/geo.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env.local', '.env'],
      isGlobal: true,
    }),
    DatabaseModule.register(),
    UsersModule,
    AuthModule,
    EventosModule,
    EntradasModule,
    CateringModule,
    EstacionamientosModule,
    QrLoginModule,
    QrModule,
    TimeModule,
    StatsModule,
    PagosModule,
    BilleteraModule,
    GeoModule,
    AiModule,
  ],
})
export class AppModule {}
