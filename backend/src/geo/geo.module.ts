// =============================================================================
// ARCHIVO: backend/src/geo/geo.module.ts
// FUNCION: Modulo NestJS de geocodificacion y mapas (/api/geo).
// =============================================================================
import { Module } from '@nestjs/common';
import { GeoController } from './geo.controller';
import { GeoService } from './geo.service';

@Module({
  controllers: [GeoController],
  providers: [GeoService],
})
export class GeoModule {}
