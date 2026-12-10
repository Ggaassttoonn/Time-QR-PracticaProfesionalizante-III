// =============================================================================
// ARCHIVO: backend/test/usuarios.e2e-spec.ts
// FUNCION: Pruebas e2e de administracion de usuarios (/api/usuarios): permisos
// exclusivos de admin, cambio de rol y bloqueo de auto-degradacion de admin.
// =============================================================================
import request from 'supertest';
import { Usuario } from '../src/common/domain.types';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Usuarios (e2e)', () => {
  let contexto: TestApp;
  let admin: Usuario;
  let participant: Usuario;

  beforeAll(async () => {
    const pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);

    await crearUsuario(pool, {
      email: 'admin@example.com',
      password: 'clave-segura-123',
      nombre: 'Administrador',
      rol: 'admin',
    });
    await crearUsuario(pool, {
      email: 'org@example.com',
      password: 'clave-segura-123',
      nombre: 'Organizadora',
      rol: 'organizer',
    });
    await crearUsuario(pool, {
      email: 'part@example.com',
      password: 'clave-segura-123',
      nombre: 'Participante',
      rol: 'participant',
    });

    admin = await usuarioDe(pool, 'admin@example.com');
    participant = await usuarioDe(pool, 'part@example.com');
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('GET /api/usuarios', () => {
    it('devuelve 401 sin token', async () => {
      await request(contexto.server).get('/api/usuarios').expect(401);
    });

    it('devuelve 403 al participant y al organizer', async () => {
      await request(contexto.server)
        .get('/api/usuarios')
        .set('Cookie', cookieDe(participant))
        .expect(403);

      await request(contexto.server)
        .get('/api/usuarios')
        .set(
          'Cookie',
          cookieDe(await usuarioDe(contexto.pool, 'org@example.com')),
        )
        .expect(403);
    });

    it('el admin lista los usuarios sin exponer el hash de contrasena', async () => {
      const response = await request(contexto.server)
        .get('/api/usuarios')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.usuarios).toHaveLength(3);
      expect(response.body.usuarios[0]).toEqual({
        id: expect.any(String),
        email: expect.any(String),
        name: expect.any(String),
        rol: expect.any(String),
      });
      expect(response.body.usuarios[0]).not.toHaveProperty('password_hash');
    });

    it('filtra por rol con ?rol=', async () => {
      const response = await request(contexto.server)
        .get('/api/usuarios?rol=organizer')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.usuarios).toHaveLength(1);
      expect(response.body.usuarios[0].email).toBe('org@example.com');
    });

    it('devuelve 400 con un ?rol= desconocido', async () => {
      const response = await request(contexto.server)
        .get('/api/usuarios?rol=superusuario')
        .set('Cookie', cookieDe(admin))
        .expect(400);

      expect(response.body.error).toBe('Rol invalido');
    });
  });

  describe('PATCH /api/usuarios/:id', () => {
    it('devuelve 403 al participant', async () => {
      await request(contexto.server)
        .patch(`/api/usuarios/${participant.id}`)
        .set('Cookie', cookieDe(participant))
        .send({ rol: 'admin' })
        .expect(403);
    });

    it('devuelve 400 con un rol desconocido', async () => {
      const response = await request(contexto.server)
        .patch(`/api/usuarios/${participant.id}`)
        .set('Cookie', cookieDe(admin))
        .send({ rol: 'superusuario' })
        .expect(400);

      expect(response.body.error).toBe('Rol invalido');
    });

    it('devuelve 400 si falta el rol', async () => {
      await request(contexto.server)
        .patch(`/api/usuarios/${participant.id}`)
        .set('Cookie', cookieDe(admin))
        .send({})
        .expect(400);
    });

    it('cambia el rol y devuelve el usuario actualizado', async () => {
      const response = await request(contexto.server)
        .patch(`/api/usuarios/${participant.id}`)
        .set('Cookie', cookieDe(admin))
        .send({ rol: 'staff' })
        .expect(200);

      expect(response.body.user.rol).toBe('staff');
      expect(response.body.user).not.toHaveProperty('password_hash');
    });

    it('acepta los cuatro roles validos', async () => {
      for (const rol of ['admin', 'organizer', 'staff', 'participant']) {
        const response = await request(contexto.server)
          .patch(`/api/usuarios/${participant.id}`)
          .set('Cookie', cookieDe(admin))
          .send({ rol })
          .expect(200);

        expect(response.body.user.rol).toBe(rol);
      }
    });

    it('devuelve 404 si el usuario no existe', async () => {
      const response = await request(contexto.server)
        .patch('/api/usuarios/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin))
        .send({ rol: 'staff' })
        .expect(404);

      expect(response.body.error).toBe('Usuario no encontrado');
    });

    it('el admin no puede bajarse su propio rol', async () => {
      const response = await request(contexto.server)
        .patch(`/api/usuarios/${admin.id}`)
        .set('Cookie', cookieDe(admin))
        .send({ rol: 'participant' })
        .expect(403);

      expect(response.body.error).toBe(
        'No puedes quitarte tu propio rol de administrador',
      );
    });
  });
});
