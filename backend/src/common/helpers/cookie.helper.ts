// =============================================================================
// ARCHIVO: backend/src/common/helpers/cookie.helper.ts
// FUNCION: Construye las opciones seguras para las cookies de sesion (httpOnly,
// sameSite: lax y secure condicionado a produccion sobre conexion HTTPS).
// =============================================================================
import { Response } from 'express';

/**
 * Opciones de las cookies de sesion. `secure` depende de la conexion real:
 * un navegador no guarda cookies Secure recibidas por HTTP (salvo localhost),
 * asi que en un despliegue servido por HTTP la sesion se perderia en el primer
 * request y la app mostraria "Tu sesion expiro". Con HTTPS (directo o detras
 * de un proxy que envia X-Forwarded-Proto, ver `trust proxy`) la cookie es Secure.
 */
export function opcionesCookieSesion(res: Response, maxAgeMs: number) {
  const seguro =
    process.env.NODE_ENV === 'production' && res.req?.secure === true;
  return {
    httpOnly: true,
    secure: seguro,
    sameSite: 'lax' as const,
    maxAge: maxAgeMs,
    path: '/',
  };
}
