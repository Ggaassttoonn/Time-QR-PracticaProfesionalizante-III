// =============================================================================
// ARCHIVO: backend/src/common/helpers/public-origin.helper.ts
// FUNCION: Resuelve el origen publico canonico (PUBLIC_BASE_URL / FRONTEND_URL
// o host de la peticion) para armar URLs de codigos QR, callbacks y checkout.
// =============================================================================
import type { Request } from 'express';

/**
 * URL base publica de la app (sin barra final). Se usa para generar enlaces/QR
 * que apunten al dominio canonico aunque la peticion llegue por otro host o
 * detras de un proxy. Prioriza PUBLIC_BASE_URL/FRONTEND_URL.
 */
export function getPublicOrigin(
  req?: Pick<Request, 'protocol' | 'get'>,
): string {
  const configured = (
    process.env.PUBLIC_BASE_URL ??
    process.env.FRONTEND_URL ??
    ''
  ).trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (!req) return '';
  const host = req.get('host') ?? 'localhost';
  return `${req.protocol}://${host}`;
}

const LOCAL_HOST_RE =
  /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)(?::\d+)?$/i;

/** true si el origen es localhost/127.0.0.1/[::1] (Google admite HTTP ahi). */
export function isLocalOrigin(origin: string): boolean {
  const host = origin.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  return LOCAL_HOST_RE.test(host);
}

function firstHeaderValue(value: string | undefined): string {
  return (value ?? '').split(',')[0]?.trim() ?? '';
}

/**
 * Origen real desde el que el navegador hizo la peticion (sin barra final),
 * respetando x-forwarded-* cuando hay un proxy inverso delante.
 */
export function getRequestOrigin(
  req?: Pick<Request, 'protocol' | 'get'>,
): string {
  if (!req) return '';
  const host =
    firstHeaderValue(req.get('x-forwarded-host')) ||
    firstHeaderValue(req.get('host')) ||
    'localhost';
  const protocol =
    firstHeaderValue(req.get('x-forwarded-proto')) || req.protocol || 'http';
  return `${protocol}://${host}`.replace(/\/+$/, '');
}

/**
 * Origen para el flujo OAuth 2.0 por redireccion. Google exige que el
 * `redirect_uri` coincida exactamente con el origen desde el que se inicia el
 * flujo, por lo que en localhost respetamos el host real del navegador
 * (http://localhost:5173, http://localhost:8087, ...) aunque
 * PUBLIC_BASE_URL/FRONTEND_URL apunten a produccion. Fuera de localhost se
 * mantiene el dominio canonico configurado.
 */
export function getOAuthOrigin(
  req?: Pick<Request, 'protocol' | 'get'>,
): string {
  const requestOrigin = getRequestOrigin(req);
  const configured = (
    process.env.PUBLIC_BASE_URL ??
    process.env.FRONTEND_URL ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (!requestOrigin) return configured;

  if (isLocalOrigin(requestOrigin)) return requestOrigin;

  return configured || requestOrigin;
}
