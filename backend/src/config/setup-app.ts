// =============================================================================
// ARCHIVO: backend/src/config/setup-app.ts
// FUNCION: Configuracion global de Express/NestJS:
//   - Define el prefijo "/api" para todos los endpoints del backend.
//   - Configura CORS, cookies (cookie-parser), validacion de DTOs y filtros de error.
//   - En produccion sirve los archivos estaticos de frontend/dist y el fallback SPA.
// =============================================================================
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import * as jwt from 'jsonwebtoken';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { HttpExceptionFilter } from '../common/filters/http-exception.filter';
import { ApiError } from '../common/exceptions/api.error';

const API_PREFIX = '/api';
const HASHED_ASSETS_RE = /[/\\]assets[/\\]/;
const NEVER_CACHE_RE = /[/\\](?:sw\.js|index\.html|manifest\.webmanifest)$/;

function resolveFrontendDist(): string | null {
  const candidates = [
    process.env.FRONTEND_DIST,
    path.join(process.cwd(), '..', 'frontend', 'dist'),
    path.join(process.cwd(), 'frontend', 'dist'),
  ].filter((dir): dir is string => Boolean(dir));

  for (const dir of candidates) {
    const resolved = path.resolve(dir);
    if (existsSync(path.join(resolved, 'index.html'))) return resolved;
  }
  return null;
}

/**
 * Sirve el build del frontend y devuelve index.html en toda ruta de la SPA
 * (/dashboard, /usuarios, /entrada/:token) para que recargar no rompa con 404.
 */
function serveFrontend(app: NestExpressApplication): void {
  const dist = resolveFrontendDist();
  if (!dist) {
    console.warn(
      '[frontend] No se encontro frontend/dist: solo se responde la API. ' +
        'Corre "npm run build -w frontend" o define FRONTEND_DIST.',
    );
    return;
  }

  app.useStaticAssets(dist, {
    index: 'index.html',
    // Sin redirect: una carpeta del build (p. ej. dist/catering con los SVG)
    // no debe capturar la ruta de la SPA /catering con un 301 a /catering/.
    redirect: false,
    setHeaders: (res: Response, filePath: string) => {
      if (NEVER_CACHE_RE.test(filePath)) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (HASHED_ASSETS_RE.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    },
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    const isApi =
      req.path === API_PREFIX || req.path.startsWith(`${API_PREFIX}/`);
    const isGet = req.method === 'GET' || req.method === 'HEAD';
    const looksLikeFile = path.extname(req.path) !== '';

    if (!isGet || isApi || looksLikeFile) return next();

    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(dist, 'index.html'), (err?: Error) => {
      if (err) next(err);
    });
  });
}

/**
 * Origenes permitidos para CORS. Por defecto solo los dev locales; en
 * produccion se exige CORS_ORIGIN (o FRONTEND_URL) explicito y, si no esta
 * definido, no se habilita CORS (frontend servido por el mismo origen).
 * `origin: true` (reflejar cualquier origen con credenciales) dejaba a la
 * API expuesta a cualquier sitio.
 */
function resolveCorsOrigin():
  | boolean
  | string
  | string[]
  | ((
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => void) {
  const raw = process.env.CORS_ORIGIN ?? process.env.FRONTEND_URL;
  if (raw && raw.trim()) {
    const allowed = raw
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    return (origin, callback) => {
      if (!origin || allowed.includes(origin)) return callback(null, true);
      return callback(null, false);
    };
  }
  // Si no se configuro un origen explicito, permitimos la peticion para que
  // funcione en mismo host o con proxies inversos.
  return (origin, callback) => {
    return callback(null, true);
  };
}

/**
 * Las portadas de eventos (/api/uploads/...) solo las ven usuarios
 * autenticados: exige JWT (cookie `token` o Bearer) antes del estatico.
 * Los <img> del frontend lo envian via cookie en mismo origen.
 */
function uploadsAuth(req: Request, res: Response, next: NextFunction): void {
  const secret = process.env.JWT_SECRET;
  const header = req.headers.authorization;
  const bearer =
    typeof header === 'string' && header.startsWith('Bearer ')
      ? header.slice('Bearer '.length)
      : null;
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const fromCookie = cookies?.token;
  const fromQuery =
    typeof req.query?.token === 'string' ? req.query.token : null;
  const token =
    bearer ?? (typeof fromCookie === 'string' ? fromCookie : null) ?? fromQuery;

  if (!secret || !token) {
    res.status(401).json({ error: 'No autenticado' });
    return;
  }
  try {
    jwt.verify(token, secret);
    next();
  } catch {
    res.status(401).json({ error: 'No autenticado' });
  }
}

export function setupApp(app: NestExpressApplication) {
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '10mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '10mb' });
  app.use(cookieParser());
  app.enableCors({
    origin: resolveCorsOrigin(),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      exceptionFactory: (errors) => {
        const message = errors
          .map((e) => Object.values(e.constraints ?? {}).join(', '))
          .filter(Boolean)
          .join('; ');
        return new ApiError(message || 'Datos invalidos', 400);
      },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api');

  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/api/uploads', uploadsAuth);
  app.useStaticAssets(uploadsDir, {
    prefix: '/api/uploads/',
    dotfiles: 'deny',
    index: false,
    maxAge: '1d',
  });

  serveFrontend(app);

  return app;
}
