// =============================================================================
// ARCHIVO: backend/src/common/helpers/cookie.helper.spec.ts
// FUNCION: Pruebas unitarias de opcionesCookieSesion segun entorno y protocolo.
// =============================================================================
import { Response } from 'express';
import { opcionesCookieSesion } from './cookie.helper';

function resRespuesta(secure: boolean): Response {
  return { req: { secure } } as unknown as Response;
}

describe('opcionesCookieSesion', () => {
  const entornoOriginal = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = entornoOriginal;
  });

  it('es Secure solo en produccion y con conexion HTTPS', () => {
    process.env.NODE_ENV = 'production';
    expect(opcionesCookieSesion(resRespuesta(true), 1000).secure).toBe(true);
  });

  it('no es Secure por HTTP, aunque sea produccion (el navegador la descartaria)', () => {
    process.env.NODE_ENV = 'production';
    expect(opcionesCookieSesion(resRespuesta(false), 1000).secure).toBe(false);
  });

  it('no es Secure fuera de produccion', () => {
    process.env.NODE_ENV = 'development';
    expect(opcionesCookieSesion(resRespuesta(true), 1000).secure).toBe(false);
  });

  it('conserva httpOnly, sameSite, path y maxAge', () => {
    process.env.NODE_ENV = 'development';
    expect(opcionesCookieSesion(resRespuesta(false), 5000)).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 5000,
      path: '/',
    });
  });
});
