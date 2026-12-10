// =============================================================================
// ARCHIVO: backend/test/support/test-app.ts
// FUNCION: Levanta la aplicacion NestJS real (AppModule + setupApp) para e2e
// y provee utilidades de firma JWT, lectura de cookies y carga de usuarios.
// =============================================================================
import { Test } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { App } from 'supertest/types';
import * as jwt from 'jsonwebtoken';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/config/setup-app';
import { Usuario } from '../../src/common/domain.types';
import { Pool } from 'pg';
import { leerUsuario } from './real-db';

export const JWT_SECRET_TEST = 'secreto-de-pruebas-time-qr';

export type TestApp = {
  app: NestExpressApplication;
  server: App;
  pool: Pool;
};

/**
 * Levanta la aplicacion completa (mismos modulos, pipes, filtro y prefijo que
 * main.ts) con el pool de la base de pruebas (PostgreSQL real, ver real-db.ts).
 */
export async function createTestApp(pool: Pool): Promise<TestApp> {
  process.env.JWT_SECRET = JWT_SECRET_TEST;
  process.env.JWT_EXPIRES_IN = '60m';
  process.env.NODE_ENV = 'test';

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider('DATABASE_POOL')
    .useValue(pool)
    .compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();

  return { app, server: app.getHttpServer() as App, pool };
}

export function tokenPara(usuario: {
  id: string;
  email: string;
  rol: string;
}): string {
  return jwt.sign(
    { sub: usuario.id, email: usuario.email, rol: usuario.rol },
    JWT_SECRET_TEST,
    { expiresIn: '60m' },
  );
}

export function authCookie(token: string): string {
  return `token=${token}`;
}

export function extractCookie(
  response: { headers: Record<string, string | string[] | undefined> },
  name = 'token',
): string | undefined {
  const raw = response.headers['set-cookie'];
  const cookies = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const match = cookies.find((c) => c.startsWith(`${name}=`));
  return match ? match.split(';')[0] : undefined;
}

export async function usuarioDe(pool: Pool, email: string): Promise<Usuario> {
  return leerUsuario(pool, email);
}
