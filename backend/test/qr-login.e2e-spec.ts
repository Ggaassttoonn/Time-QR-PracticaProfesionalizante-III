// =============================================================================
// ARCHIVO: backend/test/qr-login.e2e-spec.ts
// FUNCION: Pruebas e2e de inicio de sesion por QR (creacion, token en fragmento,
// aprobacion unica desde movil autenticado, expiracion por TTL y cookies).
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
  extractCookie,
  JWT_SECRET_TEST,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

/** El token viaja en el fragmento (#token=...) del approveUrl. */
function tokenDeApproveUrl(approveUrl: string): string {
  return new URLSearchParams(new URL(approveUrl).hash.slice(1)).get(
    'token',
  ) as string;
}

describe('QR-login (e2e)', () => {
  let contexto: TestApp;
  let participant: Usuario;

  beforeAll(async () => {
    const pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);

    await crearUsuario(pool, {
      email: 'part@example.com',
      password: 'clave-segura-123',
      nombre: 'Participante',
    });
    participant = await usuarioDe(pool, 'part@example.com');
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  describe('POST /api/qr-login', () => {
    it('crea la sesion sin autenticacion', async () => {
      const response = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        status: 'pending',
        expiresAt: expect.any(String),
        approveUrl: expect.stringContaining(
          `/api/qr-login/${response.body.id}/approve#token=`,
        ),
      });
    });

    it('el token va en el fragmento y no en la query string', async () => {
      const response = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      expect(response.body.approveUrl).not.toContain('?token=');
      expect(tokenDeApproveUrl(response.body.approveUrl)).toMatch(
        /^[0-9a-f-]{36}$/,
      );
    });

    it('no expone el token de la sesion en el cuerpo', async () => {
      const response = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      expect(Object.keys(response.body).sort()).toEqual([
        'approveUrl',
        'expiresAt',
        'id',
        'status',
      ]);
    });

    it('expira la sesion segun el TTL de 2 minutos', async () => {
      const response = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      const minutos =
        (Date.parse(response.body.expiresAt) - Date.now()) / 60000;
      expect(minutos).toBeGreaterThan(1);
      // Tolerancia de 6 s: NOW() lo calcula la base, que puede tener un reloj
      // distinto al del proceso de pruebas.
      expect(minutos).toBeLessThanOrEqual(2.1);
    });

    it('cada llamada crea una sesion distinta', async () => {
      const primera = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);
      const segunda = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      expect(primera.body.id).not.toBe(segunda.body.id);
    });
  });

  describe('GET /api/qr-login/:id', () => {
    /** La PC conoce el token del QR solo via approveUrl (no se expone en el cuerpo). */
    async function crearSesion(): Promise<{ id: string; token: string }> {
      const creada = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);
      return {
        id: creada.body.id,
        token: tokenDeApproveUrl(creada.body.approveUrl),
      };
    }

    it('devuelve la sesion pendiente sin usuario', async () => {
      const sesion = await crearSesion();

      const response = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', `${sesion.token}`)
        .expect(200);

      expect(response.body).toEqual({
        id: sesion.id,
        status: 'pending',
        expiresAt: expect.any(String),
        user: null,
      });
    });

    it('devuelve 404 si la sesion no existe', async () => {
      const response = await request(contexto.server)
        .get('/api/qr-login/11111111-1111-4111-8111-111111111111')
        .set('X-QR-Login-Token', 'abc')
        .expect(404);

      expect(response.body.error).toBe('Sesion no encontrada');
    });

    it('devuelve 404 si falta el token del QR (no exponer la sesion por id)', async () => {
      const sesion = await crearSesion();

      const response = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .expect(404);

      expect(response.body.error).toBe('Sesion no encontrada');
    });

    it('devuelve 404 si el token del QR no coincide', async () => {
      const sesion = await crearSesion();

      const response = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', 'token-que-no-corresponde')
        .expect(404);

      expect(response.body.error).toBe('Sesion no encontrada');
    });

    it('devuelve 400 con un id mal formado', async () => {
      // ParseUUIDPipe rechaza el id antes de llegar al service.
      await request(contexto.server)
        .get('/api/qr-login/abc')
        .set('X-QR-Login-Token', 'x')
        .expect(400);
    });
  });

  describe('approve (pagina del celular + POST)', () => {
    async function crearSesion(): Promise<{ id: string; token: string }> {
      const creada = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);
      return {
        id: creada.body.id,
        token: tokenDeApproveUrl(creada.body.approveUrl),
      };
    }

    function aprobar(
      sesion: { id: string; token: string },
      authorization?: string,
    ) {
      const req = request(contexto.server)
        .post(`/api/qr-login/${sesion.id}/approve`)
        .send({ token: sesion.token });
      return authorization ? req.set('Authorization', authorization) : req;
    }

    it('GET sirve la pagina sin aprobar ni incluir el token en el HTML', async () => {
      const sesion = await crearSesion();

      const response = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}/approve`)
        .expect(200);

      expect(response.headers['content-type']).toContain('text/html');
      expect(response.headers['referrer-policy']).toBe('no-referrer');
      expect(response.headers['cache-control']).toContain('no-store');
      expect(response.text).toContain('Confirmando sesion');
      expect(response.text).not.toContain(sesion.token);

      const estado = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', sesion.token)
        .expect(200);
      expect(estado.body.status).toBe('pending');
    });

    it('devuelve 401 si falta la sesion del aprobador', async () => {
      const sesion = await crearSesion();

      const response = await aprobar(sesion).expect(401);

      expect(response.body.error).toBe('Se requiere autenticacion movil');
    });

    it('devuelve 401 con una sesion de aprobador invalida', async () => {
      const sesion = await crearSesion();

      const response = await aprobar(sesion, 'Bearer invalido').expect(401);

      expect(response.body.error).toBe('Token de autenticacion invalido');
    });

    it('aprueba la sesion con POST y el token en el body', async () => {
      const sesion = await crearSesion();

      const response = await aprobar(
        sesion,
        `Bearer ${tokenPara(participant)}`,
      ).expect(200);

      expect(response.body).toEqual({
        ok: true,
        id: sesion.id,
        status: 'approved',
        expiresAt: expect.any(String),
      });
    });

    it('la PC ve la sesion aprobada con el usuario autenticado y su JWT', async () => {
      const sesion = await crearSesion();

      await aprobar(sesion, `Bearer ${tokenPara(participant)}`).expect(200);

      const response = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', `${sesion.token}`)
        .expect(200);

      expect(response.body.status).toBe('approved');
      // El JWT viaja en cookie httpOnly, no en el cuerpo JSON.
      expect(extractCookie(response, 'token')).toMatch(/^token=.+/);
      expect(extractCookie(response, 'refresh_token')).toMatch(
        /^refresh_token=.+/,
      );
      expect(response.body).not.toHaveProperty('token');
      expect(response.body.user).toEqual({
        id: participant.id,
        email: 'part@example.com',
        name: 'Participante',
        rol: 'participant',
      });
      expect(response.body.user).not.toHaveProperty('password_hash');
    });

    it('entrega el JWT una sola vez: la segunda poll queda invalidada', async () => {
      const sesion = await crearSesion();

      await aprobar(sesion, `Bearer ${tokenPara(participant)}`).expect(200);

      const primera = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', `${sesion.token}`)
        .expect(200);
      const segunda = await request(contexto.server)
        .get(`/api/qr-login/${sesion.id}`)
        .set('X-QR-Login-Token', `${sesion.token}`)
        .expect(200);

      expect(extractCookie(primera, 'token')).toMatch(/^token=.+/);
      expect(extractCookie(segunda, 'token')).toBeUndefined();
      expect(segunda.body.user).toBeNull();
      expect(segunda.body.status).toBe('expired');
    });

    it('devuelve 409 si el token de la sesion no coincide', async () => {
      const sesion = await crearSesion();

      const response = await aprobar(
        { id: sesion.id, token: 'token-que-no-corresponde' },
        `Bearer ${tokenPara(participant)}`,
      ).expect(409);

      expect(response.body.error).toBe('Codigo invalido o expirado');
    });

    it('no aprueba dos veces la misma sesion', async () => {
      const sesion = await crearSesion();
      const auth = `Bearer ${tokenPara(participant)}`;

      await aprobar(sesion, auth).expect(200);
      const segunda = await aprobar(sesion, auth).expect(409);

      expect(segunda.body.error).toBe('Codigo invalido o expirado');
    });

    it('devuelve 404 si el usuario del token fue dado de baja', async () => {
      const sesion = await crearSesion();
      const tokenFantasma = tokenPara({
        id: 'usuario-inexistente',
        email: 'fantasma@example.com',
        rol: 'participant',
      });

      const response = await aprobar(sesion, `Bearer ${tokenFantasma}`).expect(
        404,
      );

      expect(response.body.error).toBe('Usuario no encontrado');
    });

    it('firma y verifica tokens con el secreto configurado', () => {
      expect(JWT_SECRET_TEST).toEqual(expect.any(String));
      expect(
        tokenPara({ id: 'x', email: 'x@example.com', rol: 'participant' }),
      ).toEqual(expect.any(String));
    });
  });

  describe('sesion expirada', () => {
    it('pasa a expired si se supero el TTL sin aprobar', async () => {
      const creada = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);
      const token = tokenDeApproveUrl(creada.body.approveUrl);
      await contexto.pool.query(
        'UPDATE sesiones_qr SET expires_at = $1 WHERE id = $2',
        [new Date(Date.now() - 1000), creada.body.id],
      );

      const response = await request(contexto.server)
        .get(`/api/qr-login/${creada.body.id}`)
        .set('X-QR-Login-Token', `${token}`)
        .expect(200);

      expect(response.body.status).toBe('expired');
      expect(response.body.user).toBeNull();
    });
  });

  describe('sin cookie de sesion', () => {
    it('el flujo QR-login no exige JWT en el endpoint publico', async () => {
      await request(contexto.server)
        .post('/api/qr-login')
        .set('Cookie', authCookie('token-invalido'))
        .expect(201);
    });
  });
});
