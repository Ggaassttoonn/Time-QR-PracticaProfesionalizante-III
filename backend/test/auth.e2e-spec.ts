import request from 'supertest';
import { FakePool } from './support/fake-pool';
import {
  authCookie,
  createTestApp,
  extractCookie,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Auth (e2e)', () => {
  let contexto: TestApp;

  beforeAll(async () => {
    contexto = await createTestApp(new FakePool());
  });

  afterAll(async () => {
    await contexto.app.close();
  });

  describe('POST /api/auth/register', () => {
    const valido = {
      email: 'nuevo@example.com',
      password: 'clave-segura-123',
      nombre: 'Nuevo Usuario',
    };

    it('crea el usuario y responde 201 con token y usuario publico', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send(valido)
        .expect(201);

      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toEqual({
        id: expect.any(String),
        email: 'nuevo@example.com',
        name: 'Nuevo Usuario',
        rol: 'participant',
      });
      expect(response.body.user).not.toHaveProperty('password_hash');
    });

    it('guarda la contrasena hasheada en la base', async () => {
      await request(contexto.server).post('/api/auth/register').send(valido);

      const user = usuarioDe(contexto.pool, 'nuevo@example.com');
      expect(user.password_hash).not.toBe(valido.password);
      expect(user.password_hash).toMatch(/^\$2[aby]\$/);
    });

    it('establece la cookie httpOnly con el token', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'cookie@example.com' });

      const cookie = extractCookie(response);
      expect(cookie).toBeDefined();
      expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
      expect(cookie).toBe(`token=${response.body.token}`);
    });

    it('rechaza un email con formato invalido (400)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'no-es-un-email' })
        .expect(400);

      expect(response.body.error).toContain('Email invalido');
    });

    it('rechaza una contrasena de menos de 8 caracteres (400)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, password: '1234567' })
        .expect(400);

      expect(response.body.error).toContain(
        'La contrasena debe tener al menos 8 caracteres',
      );
    });

    it('acepta una contrasena de exactamente 8 caracteres', async () => {
      await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'ocho@example.com', password: '12345678' })
        .expect(201);
    });

    it('rechaza una contrasena numerica o vacia', async () => {
      await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'vacio@example.com', password: '' })
        .expect(400);

      await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'numero@example.com', password: 123456789 })
        .expect(400);
    });

    it('rechaza email y contrasena faltantes (400)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({})
        .expect(400);

      expect(response.body.error).toEqual(expect.any(String));
    });

    it('ignora campos extra como rol (queda participant)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'sube@example.com', rol: 'admin' })
        .expect(201);

      expect(response.body.user.rol).toBe('participant');
    });

    it('rechaza un email ya registrado (409)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send(valido)
        .expect(409);

      expect(response.body.error).toBe('El email ya esta registrado');
    });

    it('normaliza el email a minusculas', async () => {
      await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: 'MAYUSCULAS@Example.COM' })
        .expect(201);

      const user = contexto.pool.usuarios.find((u) =>
        (u.email as string).startsWith('mayusculas@'),
      );
      expect(user).toBeDefined();
    });

    // Defecto 2 (docs/pruebas.md): el pipe valida antes de aplicar el trim,
    // asi que un email con espacios-leading es rechazado por el @IsEmail.
    it('rechaza un email con espacios alrededor (400) - Defecto 2', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/register')
        .send({ ...valido, email: ' con-espacios@example.com ' })
        .expect(400);

      expect(response.body.error).toContain('Email invalido');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeAll(async () => {
      await contexto.pool.crearUsuario({
        email: 'ana@example.com',
        password: 'clave-segura-123',
        nombre: 'Ana',
        rol: 'organizer',
      });
    });

    // Defecto 1 (docs/pruebas.md): Nest responde 201 por defecto en los POST,
    // por eso login y logout devuelven 201 y no 200.
    it('responde 201 (defecto 1) con token, usuario y cookie', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'ana@example.com', password: 'clave-segura-123' })
        .expect(201);

      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toEqual({
        id: expect.any(String),
        email: 'ana@example.com',
        name: 'Ana',
        rol: 'organizer',
      });
      expect(response.body.user).not.toHaveProperty('password_hash');
      expect(extractCookie(response)).toBe(`token=${response.body.token}`);
    });

    it('acepta el email con mayusculas', async () => {
      await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'ANA@EXAMPLE.COM', password: 'clave-segura-123' })
        .expect(201);
    });

    it('rechaza un email con espacios alrededor (400) - Defecto 2', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: '  ANA@EXAMPLE.COM ', password: 'clave-segura-123' })
        .expect(400);

      expect(response.body.error).toContain('Email invalido');
    });

    it('devuelve 401 con credenciales incorrectas', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'ana@example.com', password: 'clave-equivocada' })
        .expect(401);

      expect(response.body.error).toBe('Credenciales invalidas');
    });

    it('devuelve 401 si el usuario no existe', async () => {
      await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'nadie@example.com', password: 'clave-segura-123' })
        .expect(401);
    });

    it('devuelve 400 con email invalido antes de consultar la base', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/login')
        .send({ email: 'no-es-un-email', password: 'clave-segura-123' })
        .expect(400);

      expect(response.body.error).toContain('Email invalido');
    });
  });

  describe('GET /api/auth/me', () => {
    it('devuelve 401 sin cookie de sesion', async () => {
      const response = await request(contexto.server)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.error).toBe('No autenticado');
    });

    it('devuelve 401 con un token invalido', async () => {
      await request(contexto.server)
        .get('/api/auth/me')
        .set('Cookie', authCookie('token-que-no-es-valido'))
        .expect(401);
    });

    it('devuelve el usuario publico con cookie valida', async () => {
      const user = usuarioDe(contexto.pool, 'ana@example.com');

      const response = await request(contexto.server)
        .get('/api/auth/me')
        .set('Cookie', authCookie(tokenPara(user)))
        .expect(200);

      expect(response.body.user).toEqual({
        id: user.id,
        email: 'ana@example.com',
        name: 'Ana',
        rol: 'organizer',
      });
      expect(response.body.user).not.toHaveProperty('password_hash');
    });

    it('acepta el token en el header Authorization Bearer', async () => {
      const user = usuarioDe(contexto.pool, 'ana@example.com');

      await request(contexto.server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPara(user)}`)
        .expect(200);
    });

    it('devuelve 401 si el usuario del token ya no existe', async () => {
      const token = tokenPara({
        id: 'usuario-inexistente',
        email: 'fantasma@example.com',
        rol: 'admin',
      });

      await request(contexto.server)
        .get('/api/auth/me')
        .set('Cookie', authCookie(token))
        .expect(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('devuelve 401 sin cookie de sesion', async () => {
      await request(contexto.server).post('/api/auth/logout').expect(401);
    });

    it('limpia la cookie y responde ok con sesion valida (201, Defecto 1)', async () => {
      const response = await request(contexto.server)
        .post('/api/auth/logout')
        .set(
          'Cookie',
          authCookie(tokenPara(usuarioDe(contexto.pool, 'ana@example.com'))),
        )
        .expect(201);

      expect(response.body).toEqual({ ok: true });
      expect(response.headers['set-cookie'][0]).toContain('token=;');
    });
  });
});
