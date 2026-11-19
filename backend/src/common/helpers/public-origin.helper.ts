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
