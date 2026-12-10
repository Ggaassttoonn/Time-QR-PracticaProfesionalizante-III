// =============================================================================
// ARCHIVO: backend/src/common/helpers/public-origin.helper.spec.ts
// FUNCION: Pruebas unitarias de resolucion de URL publica y origen OAuth.
// =============================================================================
import {
  getOAuthOrigin,
  getPublicOrigin,
  getRequestOrigin,
  isLocalOrigin,
} from './public-origin.helper';
import type { Request } from 'express';

type Req = Pick<Request, 'protocol' | 'get'>;

function reqFalsa(
  host: string,
  protocol = 'http',
  headers: Record<string, string> = {},
): Req {
  return {
    protocol,
    get: (name: string) =>
      name.toLowerCase() === 'host' ? host : headers[name.toLowerCase()],
  } as unknown as Req;
}

describe('public-origin.helper', () => {
  const envOriginal = {
    PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };

  afterEach(() => {
    process.env.PUBLIC_BASE_URL = envOriginal.PUBLIC_BASE_URL;
    process.env.FRONTEND_URL = envOriginal.FRONTEND_URL;
  });

  describe('getRequestOrigin', () => {
    it('usa el host de la peticion sin barra final', () => {
      expect(getRequestOrigin(reqFalsa('localhost:5173'))).toBe(
        'http://localhost:5173',
      );
    });

    it('respeta x-forwarded-proto y x-forwarded-host detras de un proxy', () => {
      const req = reqFalsa('backend:3000', 'http', {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'timeqr.kontala.com.ar',
      });
      expect(getRequestOrigin(req)).toBe('https://timeqr.kontala.com.ar');
    });

    it('toma el primer valor si el proxy encadena varios', () => {
      const req = reqFalsa('backend:3000', 'http', {
        'x-forwarded-proto': 'https, http',
        'x-forwarded-host': 'timeqr.kontala.com.ar, proxy',
      });
      expect(getRequestOrigin(req)).toBe('https://timeqr.kontala.com.ar');
    });
  });

  describe('getOAuthOrigin', () => {
    it('en localhost usa el origen real aunque PUBLIC_BASE_URL sea produccion', () => {
      process.env.PUBLIC_BASE_URL = 'https://timeqr.kontala.com.ar';
      process.env.FRONTEND_URL = 'https://timeqr.kontala.com.ar';
      expect(getOAuthOrigin(reqFalsa('localhost:5173'))).toBe(
        'http://localhost:5173',
      );
      expect(getOAuthOrigin(reqFalsa('127.0.0.1:8087'))).toBe(
        'http://127.0.0.1:8087',
      );
      expect(getOAuthOrigin(reqFalsa('[::1]:5173'))).toBe('http://[::1]:5173');
    });

    it('fuera de localhost mantiene el dominio canonico configurado', () => {
      process.env.PUBLIC_BASE_URL = 'https://timeqr.kontala.com.ar';
      process.env.FRONTEND_URL = 'https://timeqr.kontala.com.ar';
      expect(getOAuthOrigin(reqFalsa('timeqr.duckdns.org:8087'))).toBe(
        'https://timeqr.kontala.com.ar',
      );
    });

    it('sin configuracion usa el origen de la peticion', () => {
      delete process.env.PUBLIC_BASE_URL;
      delete process.env.FRONTEND_URL;
      expect(getOAuthOrigin(reqFalsa('timeqr.kontala.com.ar', 'https'))).toBe(
        'https://timeqr.kontala.com.ar',
      );
    });
  });

  describe('isLocalOrigin', () => {
    it('reconoce localhost, 127.x y [::1] con o sin puerto', () => {
      expect(isLocalOrigin('http://localhost:5173')).toBe(true);
      expect(isLocalOrigin('http://127.0.0.1:8087')).toBe(true);
      expect(isLocalOrigin('http://[::1]:5173')).toBe(true);
      expect(isLocalOrigin('http://localhost')).toBe(true);
    });

    it('no considera locales una IP publica ni un dominio', () => {
      expect(isLocalOrigin('http://149.34.224.89:8087')).toBe(false);
      expect(isLocalOrigin('https://timeqr.kontala.com.ar')).toBe(false);
    });
  });

  describe('getPublicOrigin', () => {
    it('sigue priorizando la URL configurada para enlaces y QR', () => {
      process.env.PUBLIC_BASE_URL = 'https://timeqr.kontala.com.ar/';
      expect(getPublicOrigin(reqFalsa('localhost:5173'))).toBe(
        'https://timeqr.kontala.com.ar',
      );
    });
  });
});
