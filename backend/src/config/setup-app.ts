import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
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

export function setupApp(app: NestExpressApplication) {
  app.use(cookieParser());
  app.enableCors({
    origin: true,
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

  app.useStaticAssets(path.join(process.cwd(), 'uploads'), {
    prefix: '/api/uploads/',
  });

  serveFrontend(app);

  return app;
}
