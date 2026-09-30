import request from 'supertest';
import { Evento, Usuario } from '../src/common/domain.types';
import { FakePool } from './support/fake-pool';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Entradas (e2e)', () => {
  let contexto: TestApp;
  let admin: Usuario;
  let organizer: Usuario;
  let otroOrganizer: Usuario;
  let participant: Usuario;
  let staff: Usuario;
  let eventoPublicado: Evento;
  let eventoBorrador: Evento;

  beforeAll(async () => {
    const pool = new FakePool();
    contexto = await createTestApp(pool);

    await pool.crearUsuario({
      email: 'admin@example.com',
      password: 'clave-segura-123',
      rol: 'admin',
    });
    await pool.crearUsuario({
      email: 'org@example.com',
      password: 'clave-segura-123',
      rol: 'organizer',
    });
    await pool.crearUsuario({
      email: 'org2@example.com',
      password: 'clave-segura-123',
      rol: 'organizer',
    });
    await pool.crearUsuario({
      email: 'part@example.com',
      password: 'clave-segura-123',
      rol: 'participant',
    });
    await pool.crearUsuario({
      email: 'staff@example.com',
      password: 'clave-segura-123',
      rol: 'staff',
    });

    admin = usuarioDe(pool, 'admin@example.com');
    organizer = usuarioDe(pool, 'org@example.com');
    otroOrganizer = usuarioDe(pool, 'org2@example.com');
    participant = usuarioDe(pool, 'part@example.com');
    staff = usuarioDe(pool, 'staff@example.com');

    eventoPublicado = await pool.crearEvento({
      organizador_id: organizer.id,
      nombre: 'Evento con aforo',
      aforo: 10,
      estado: 'publicado',
    });
    eventoBorrador = await pool.crearEvento({
      organizador_id: organizer.id,
      nombre: 'Evento sin publicar',
      aforo: 5,
      estado: 'borrador',
    });
  });

  afterAll(async () => {
    await contexto.app.close();
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('POST /api/eventos/:id/entradas', () => {
    it('emite una entrada valida para el titular autenticado', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      expect(response.body.entrada).toEqual(
        expect.objectContaining({
          status: 'valida',
          evento_id: eventoPublicado.id,
          titular_id: participant.id,
          eventName: 'Evento con aforo',
        }),
      );
      expect(response.body.entrada.token).toEqual(expect.any(String));
    });

    it('devuelve 401 sin token', async () => {
      await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .expect(401);
    });

    it('devuelve 403 al staff', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoBorrador.id}/entradas`)
        .set('Cookie', cookieDe(staff))
        .expect(403);

      expect(response.body.error).toBe('No autorizado');
    });

    it('devuelve 403 si el evento no esta publicado', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoBorrador.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(403);

      expect(response.body.error).toBe('El evento no esta publicado');
    });

    it('devuelve 409 cuando se alcanza el aforo', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 1,
        estado: 'publicado',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(admin))
        .expect(409);

      expect(response.body.error).toBe('El evento alcanzo el aforo');
    });

    // Defecto 3 (docs/pruebas.md): el repositorio lanza EVENTO_NO_ENCONTRADO y el
    // servicio solo traduce AFORO_COMPLETO y EVENTO_NO_PUBLICADO, asi que el evento
    // inexistente termina en 500 en lugar del 404 que pide el contrato.
    it('devuelve 500 si el evento no existe (Deberia ser 404) - Defecto 3', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos/no-existe/entradas')
        .set('Cookie', cookieDe(participant))
        .expect(500);

      expect(response.body.error).toBe('Error interno del servidor');
    });

    it('no supera el aforo aunque se reintente con el mismo titular', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 1,
        estado: 'publicado',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(409);
    });
  });

  describe('GET /api/entrada/:token', () => {
    // Defecto 4 (docs/pruebas.md): el controlador aplica JwtAuthGuard a toda la
    // clase, pero el contrato marca la ruta como Publica para poder escanear el
    // QR sin sesion iniciada. Hoy responde 401.
    it('devuelve 401 sin sesion, cuando deberia ser publico - Defecto 4', async () => {
      const creada = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .get(`/api/entrada/${creada.body.entrada.token}`)
        .expect(401);

      expect(response.body.error).toBe('No autenticado');
    });

    it('devuelve la entrada con el nombre del evento con sesion valida', async () => {
      const creada = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .get(`/api/entrada/${creada.body.entrada.token}`)
        .set('Cookie', cookieDe(participant))
        .expect(200);

      expect(response.body.eventName).toBe('Evento con aforo');
      expect(response.body.status).toBe('valida');
    });

    it('devuelve 404 si el token no existe (con sesion valida)', async () => {
      const response = await request(contexto.server)
        .get('/api/entrada/token-inexistente')
        .set('Cookie', cookieDe(participant))
        .expect(404);

      expect(response.body.error).toBe('Entrada no encontrada');
    });
  });

  describe('POST /api/entrada/:token/usar', () => {
    async function emitirEntrada(): Promise<string> {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      return creada.body.entrada.token as string;
    }

    it('marca la entrada como usada para un staff', async () => {
      const token = await emitirEntrada();

      const response = await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      expect(response.body.status).toBe('usada');
      expect(response.body.eventName).toBe('Evento de prueba');
    });

    it('deja la entrada usada si se valida dos veces (idempotencia RF-17)', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      const segunda = await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      expect(segunda.body.status).toBe('usada');
    });

    it('registra un acceso por cada validacion', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      const accesos = contexto.pool.accesos.filter(
        (a) => a.resultado === 'aceptada',
      );
      expect(accesos.length).toBeGreaterThanOrEqual(1);
    });

    it('permite validar como organizer y como admin', async () => {
      for (const usuario of [organizer, admin]) {
        const token = await emitirEntrada();
        await request(contexto.server)
          .post(`/api/entrada/${token}/usar`)
          .set('Cookie', cookieDe(usuario))
          .expect(201);
      }
    });

    it('devuelve 403 al participant', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(participant))
        .expect(403);
    });

    it('devuelve 401 sin token de sesion', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .expect(401);
    });

    it('devuelve 404 si la entrada no existe', async () => {
      await request(contexto.server)
        .post('/api/entrada/token-inexistente/usar')
        .set('Cookie', cookieDe(staff))
        .expect(404);
    });

    it('expira la entrada si la fecha de vencimiento ya paso', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      const entrada = creada.body.entrada;
      const guardada = contexto.pool.entradas.find(
        (e) => e.token === entrada.token,
      );
      guardada!.expires_at = new Date(Date.now() - 60 * 1000);

      const response = await request(contexto.server)
        .post(`/api/entrada/${entrada.token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      expect(response.body.status).toBe('expirada');
    });
  });

  describe('POST /api/entrada/:token/expirar', () => {
    async function emitirEntrada(): Promise<string> {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      return creada.body.entrada.token as string;
    }

    it('expira la entrada si el organizador es el dueño del evento', async () => {
      const token = await emitirEntrada();

      const response = await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(organizer))
        .expect(201);

      expect(response.body.status).toBe('expirada');
      expect(response.body.eventName).toBe('Evento de prueba');
    });

    it('permite expirar como admin', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(admin))
        .expect(201);
    });

    it('devuelve 403 al staff', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(staff))
        .expect(403);
    });

    it('devuelve 403 a un organizador ajeno al evento', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);
    });

    it('devuelve 401 sin token de sesion', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .expect(401);
    });

    it('devuelve 404 si la entrada no existe', async () => {
      await request(contexto.server)
        .post('/api/entrada/token-inexistente/expirar')
        .set('Cookie', cookieDe(admin))
        .expect(404);
    });
  });

  describe('GET /api/entradas', () => {
    it('devuelve 401 sin token', async () => {
      await request(contexto.server).get('/api/entradas').expect(401);
    });

    it('devuelve 403 al participant y al staff', async () => {
      await request(contexto.server)
        .get('/api/entradas')
        .set('Cookie', cookieDe(participant))
        .expect(403);

      await request(contexto.server)
        .get('/api/entradas')
        .set('Cookie', cookieDe(staff))
        .expect(403);
    });

    it('el admin lista entradas sin estadisticas si no filtra por evento', async () => {
      const response = await request(contexto.server)
        .get('/api/entradas')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.entradas.length).toBeGreaterThan(0);
      expect(response.body.stats).toBeNull();
    });

    it('el organizador lista con estadisticas al filtrar por su evento', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .get(`/api/entradas?evento_id=${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      expect(response.body.entradas).toHaveLength(1);
      expect(response.body.stats).toEqual({
        emitidas: 1,
        validas: 1,
        usadas: 0,
        expiradas: 0,
      });
    });

    it('filtra por status', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      await request(contexto.server)
        .post(`/api/entrada/${creada.body.entrada.token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      const response = await request(contexto.server)
        .get('/api/entradas?status=usada')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.entradas.length).toBeGreaterThan(0);
      expect(
        response.body.entradas.every(
          (e: { status: string }) => e.status === 'usada',
        ),
      ).toBe(true);
    });

    it('devuelve 404 si el evento filtrado no existe', async () => {
      await request(contexto.server)
        .get('/api/entradas?evento_id=no-existe')
        .set('Cookie', cookieDe(admin))
        .expect(404);
    });

    it('devuelve 403 si el organizador filtra por un evento ajeno', async () => {
      const evento = await contexto.pool.crearEvento({
        organizador_id: admin.id,
        aforo: 10,
        estado: 'publicado',
      });

      await request(contexto.server)
        .get(`/api/entradas?evento_id=${evento.id}`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);
    });
  });
});
