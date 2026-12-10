// =============================================================================
// ARCHIVO: backend/src/geo/geo.service.ts
// FUNCION: Servicio de geocodificacion de direcciones usando OpenStreetMap
// Nominatim, con cache en memoria (24 h) y control de frecuencia de consultas.
// =============================================================================
import { Injectable } from '@nestjs/common';

export interface GeoPoint {
  lat: number;
  lon: number;
}

interface NominatimResult {
  lat: string;
  lon: string;
}

// Las direcciones no cambian de lugar: cachear evita pegarle a Nominatim
// de nuevo por cada vista del mismo evento.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// Nominatim pide maximo 1 request/segundo desde un mismo cliente.
const MIN_INTERVAL_MS = 1100;

@Injectable()
export class GeoService {
  private readonly cache = new Map<
    string,
    { value: GeoPoint | null; expiresAt: number }
  >();
  private lastRequestAt = 0;

  async search(query: string): Promise<GeoPoint | null> {
    const q = query.trim();
    if (!q) return null;

    const cached = this.cache.get(q);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const value = await this.fetchFromNominatim(q);
    this.cache.set(q, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  }

  private async fetchFromNominatim(q: string): Promise<GeoPoint | null> {
    await this.throttle();

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          // Nominatim exige identificar la app en el User-Agent.
          'User-Agent': 'TimeQR-EventApp/1.0',
        },
        signal: controller.signal,
      });
      if (!res.ok) return null;

      const data = (await res.json()) as NominatimResult[];
      const first = data?.[0];
      if (!first) return null;

      return { lat: Number(first.lat), lon: Number(first.lon) };
    } catch {
      // Red caida, timeout o 502 del proveedor: no romper el endpoint,
      // devolver null para que el frontend muestre el estado de error.
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private async throttle(): Promise<void> {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < MIN_INTERVAL_MS) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_INTERVAL_MS - elapsed),
      );
    }
    this.lastRequestAt = Date.now();
  }
}
