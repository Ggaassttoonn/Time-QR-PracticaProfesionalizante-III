// =============================================================================
// ARCHIVO: backend/src/geo/geo.controller.ts
// FUNCION: Controlador de geocodificacion (/api/geo/search).
// Actua como proxy de solo lectura hacia Nominatim (OpenStreetMap) para ubicar
// direcciones de eventos en los mapas de Leaflet sin exponer el cliente a bloqueos.
// =============================================================================
import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { GeoService } from './geo.service';

// Publico (sin JwtAuthGuard): lo usa tambien la vista de entrada por token,
// que no requiere sesion. Es un proxy de solo lectura hacia Nominatim, sin
// datos sensibles ni efectos de escritura.
@Controller('geo')
export class GeoController {
  constructor(private readonly geoService: GeoService) {}

  @Get('search')
  async search(@Query('q') q?: string) {
    const query = (q ?? '').trim();
    if (!query) {
      throw new BadRequestException('Falta el parametro q');
    }
    const point = await this.geoService.search(query.slice(0, 300));
    return { point };
  }
}
