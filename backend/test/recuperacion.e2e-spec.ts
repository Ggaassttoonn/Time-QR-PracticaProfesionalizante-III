// =============================================================================
// ARCHIVO: backend/test/recuperacion.e2e-spec.ts
// FUNCION: Pruebas e2e de recuperacion de contrasena (forgot/reset password),
// proteccion contra enumeracion de cuentas y subida de archivos.
// =============================================================================
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  tabla,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

const UPLOADS = path.join(process.cwd(), 'uploads');

describe('Recuperacion de contrasena + rate-limit + uploads (e2e)', () => {
  let contexto: TestApp;

  beforeAll(async () => {
    const pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);

    await crearUsuario(pool, {
      email: 'ana@example.com',
      password: 'clave-segura-123',
      nombre: 'Ana',
      rol: 'participant',
    });
    await crearUsuario(pool, {
      email: 'bloqueo@example.com',
      password: 'clave-segura-123',
      nombre: 'Bloqueo',
      rol: 'participant',
    });
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  describe('POST /api/auth/forgot-password (RF-05)', () => {
    it('responde 200 { ok: true } para una cuenta existente', async () => {
      await request(contexto.server)
        .post('/api/auth/forgot-password')
        .send({ email: 'ana@example.com' })
        .expect(200, { ok: true });

      const ana = await usuarioDe(contexto.pool, 'ana@example.com');
      const tokens = (await tabla(contexto.pool, 'tokens_recuperacion')).filter(
        (t) => t.usuario_id === ana.id,
      );
      expect(tokens).toHaveLength(1);
      expect(tokens[0].usado).toBe(false);
    });

    it('responde 200 { ok: true } aunque el email no exista (uniforme)', async () => {
      const antes = (await tabla(contexto.pool, 'tokens_recuperacion')).length;

      await request(contexto.server)
        .post('/api/auth/forgot-password')
        .send({ email: 'nadie@example.com' })
        .expect(200, { ok: true });

      expect(await tabla(contexto.pool, 'tokens_recuperacion')).toHaveLength(
        antes,
      );
    });

    it('devuelve 400 con un email invalido', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/forgot-password')
        .send({ email: 'no-es-un-email' })
        .expect(400);

      expect(response.body.error).toContain('Email invalido');
    });
  });

  describe('POST /api/auth/reset-password (RF-05)', () => {
    it('resetea la contrasena con un token valido y lo deja usado', async () => {
      const user = await usuarioDe(contexto.pool, 'ana@example.com');
      const registro = (await tabla(contexto.pool, 'tokens_recuperacion')).find(
        (t) => t.usuario_id === user.id && t.usado === false,
      );
      expect(registro).toBeDefined();

      await request(contexto.server)
        .post('/api/auth/reset-password')
        .send({ token: registro!.token, password: 'nueva-clave-123' })
        .expect(200, { ok: true });

      const despues = (await tabla(contexto.pool, 'tokens_recuperacion')).find(
        (t) => t.id === registro!.id,
      );
      expect(despues?.usado).toBe(true);

      // la nueva contrasena entra, la vieja ya no
      await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'ana@example.com', password: 'nueva-clave-123' })
        .expect(200);
      await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'ana@example.com', password: 'clave-segura-123' })
        .expect(401);
    });

    it('rechaza reutilizar el mismo token (400)', async () => {
      const user = await usuarioDe(contexto.pool, 'ana@example.com');
      const registro = (await tabla(contexto.pool, 'tokens_recuperacion')).find(
        (t) => t.usuario_id === user.id,
      );

      const response = await request(contexto.server)
        .post('/api/auth/reset-password')
        .send({ token: registro!.token, password: 'otra-clave-123' })
        .expect(400);

      expect(response.body.error).toBe('Token invalido o expirado');
    });

    it('rechaza un token inexistente (400)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/reset-password')
        .send({ token: 'token-que-no-existe', password: 'otra-clave-123' })
        .expect(400);

      expect(response.body.error).toBe('Token invalido o expirado');
    });

    it('rechaza una contrasena de menos de 8 caracteres (400)', async () => {
      await request(contexto.server)
        .post('/api/auth/reset-password')
        .send({ token: 'cualquiera', password: 'corta' })
        .expect(400);
    });
  });

  describe('POST /api/auth/login con rate-limit (RNF-03)', () => {
    it('devuelve 429 tras 5 fallos en un minuto', async () => {
      for (let i = 0; i < 5; i++) {
        await request(contexto.server)
          .post('/api/auth/login')
          .send({ email: 'bloqueo@example.com', password: 'clave-erronea' })
          .expect(401);
      }

      const response = await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'bloqueo@example.com', password: 'clave-erronea' })
        .expect(429);

      expect(response.body.error).toContain('Demasiados intentos');
    });
  });

  describe('GET /api/uploads con auth', () => {
    const archivo = 'e2e-protegido.txt';

    beforeAll(() => {
      fs.mkdirSync(UPLOADS, { recursive: true });
      fs.writeFileSync(path.join(UPLOADS, archivo), 'contenido-protegido');
    });

    afterAll(() => {
      fs.rmSync(path.join(UPLOADS, archivo), { force: true });
    });

    it('devuelve 401 sin token', async () => {
      await request(contexto.server).get(`/api/uploads/${archivo}`).expect(401);
    });

    it('sirve el archivo con un JWT valido', async () => {
      const user = await usuarioDe(contexto.pool, 'ana@example.com');
      const response = await request(contexto.server)
        .get(`/api/uploads/${archivo}`)
        .set('Cookie', authCookie(tokenPara(user)))
        .expect(200);

      expect(response.text).toBe('contenido-protegido');
    });
  });
});
