// =============================================================================
// ARCHIVO: backend/test/entradas.e2e-spec.ts
// FUNCION: Pruebas e2e de entradas digitales (emision, limite de aforo, consulta
// publica por token, validacion idempotente en puerta, expiracion y filtros).
// =============================================================================
import request from 'supertest';
import { Evento, Usuario } from '../src/common/domain.types';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  crearEvento,
  tabla,
} from './support/real-db';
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
    const pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);

    await crearUsuario(pool, {
      email: 'admin@example.com',
      password: 'clave-segura-123',
      rol: 'admin',
    });
    await crearUsuario(pool, {
      email: 'org@example.com',
      password: 'clave-segura-123',
      rol: 'organizer',
    });
    await crearUsuario(pool, {
      email: 'org2@example.com',
      password: 'clave-segura-123',
      rol: 'organizer',
    });
    await crearUsuario(pool, {
      email: 'part@example.com',
      password: 'clave-segura-123',
      rol: 'participant',
    });
    await crearUsuario(pool, {
      email: 'staff@example.com',
      password: 'clave-segura-123',
      rol: 'staff',
    });

    admin = await usuarioDe(pool, 'admin@example.com');
    organizer = await usuarioDe(pool, 'org@example.com');
    otroOrganizer = await usuarioDe(pool, 'org2@example.com');
    participant = await usuarioDe(pool, 'part@example.com');
    staff = await usuarioDe(pool, 'staff@example.com');

    eventoPublicado = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Evento con aforo',
      aforo: 10,
      estado: 'publicado',
    });
    eventoBorrador = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Evento sin publicar',
      aforo: 5,
      estado: 'borrador',
    });
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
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

    it('permite al staff emitir una entrada gratuita', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Evento gratuito para staff',
        aforo: 10,
        estado: 'publicado',
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(staff))
        .expect(201);

      expect(response.body.entrada).toEqual(
        expect.objectContaining({
          status: 'valida',
          evento_id: evento.id,
          titular_id: staff.id,
        }),
      );
    });

    it('devuelve 403 si el evento no esta publicado', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoBorrador.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(403);

      expect(response.body.error).toBe('El evento no esta publicado');
    });

    it('devuelve 409 cuando se alcanza el aforo', async () => {
      const evento = await crearEvento(contexto.pool, {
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

    // Defecto 3 (docs/pruebas.md): quedo resuelto; el service ahora traduce
    // EVENTO_NO_ENCONTRADO a NotFoundException y responde el 404 del contrato.
    // El id debe ser un UUID v4 valido para superar ParseUUIDPipe y llegar al service.
    it('devuelve 404 si el evento no existe', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos/11111111-1111-4111-8111-111111111111/entradas')
        .set('Cookie', cookieDe(participant))
        .expect(404);

      expect(response.body.error).toBe('Evento no encontrado');
    });

    it('no supera el aforo aunque se reintente con el mismo titular', async () => {
      const evento = await crearEvento(contexto.pool, {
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
    // Contrato RF-16: consulta publica para escanear el QR sin sesion.
    it('es publico: devuelve la entrada sin sesion', async () => {
      const creada = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .get(`/api/entrada/${creada.body.entrada.token}`)
        .expect(200);

      expect(response.body.status).toBe('valida');
      expect(response.body.eventName).toBe('Evento con aforo');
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
        .get('/api/entrada/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(participant))
        .expect(404);

      expect(response.body.error).toBe('Entrada no encontrada');
    });
  });

  describe('POST /api/entrada/:token/usar', () => {
    async function emitirEntrada(): Promise<string> {
      const evento = await crearEvento(contexto.pool, {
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
        .expect(200);

      expect(response.body.status).toBe('usada');
      expect(response.body.eventName).toBe('Evento de prueba');
    });

    it('deja la entrada usada si se valida dos veces (idempotencia RF-17)', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      const segunda = await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      expect(segunda.body.status).toBe('usada');
    });

    it('registra un acceso por cada validacion', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      const accesos = (await tabla(contexto.pool, 'accesos')).filter(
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
          .expect(200);
      }
    });

    it('devuelve 403 a un organizador ajeno al evento', async () => {
      const token = await emitirEntrada();

      const response = await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);

      expect(response.body.error).toBe('No autorizado');
    });

    it('devuelve 409 si el evento esta cancelado', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      await contexto.pool.query(
        "UPDATE eventos SET estado = 'cancelado' WHERE id = $1",
        [evento.id],
      );

      const response = await request(contexto.server)
        .post(`/api/entrada/${creada.body.entrada.token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(409);

      expect(response.body.error).toBe('El evento esta cancelado');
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
        .post('/api/entrada/11111111-1111-4111-8111-111111111111/usar')
        .set('Cookie', cookieDe(staff))
        .expect(404);
    });

    it('expira la entrada si la fecha de vencimiento ya paso', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        aforo: 10,
        estado: 'publicado',
      });
      const creada = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      const entrada = creada.body.entrada;
      await contexto.pool.query(
        'UPDATE entradas SET expires_at = $1 WHERE token = $2',
        [new Date(Date.now() - 60 * 1000), entrada.token],
      );

      const response = await request(contexto.server)
        .post(`/api/entrada/${entrada.token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      expect(response.body.status).toBe('expirada');
    });
  });

  describe('POST /api/entrada/:token/expirar', () => {
    async function emitirEntrada(): Promise<string> {
      const evento = await crearEvento(contexto.pool, {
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
        .expect(200);

      expect(response.body.status).toBe('expirada');
      expect(response.body.eventName).toBe('Evento de prueba');
    });

    it('permite expirar como admin', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(admin))
        .expect(200);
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

    it('devuelve 409 y conserva el estado si la entrada ya fue usada', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/usar`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      const response = await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .set('Cookie', cookieDe(organizer))
        .expect(409);

      expect(response.body.error).toBe('La entrada ya fue usada');
      const guardada = (await tabla(contexto.pool, 'entradas')).find(
        (e) => e.token === token,
      );
      expect(guardada!.status).toBe('usada');
    });

    it('devuelve 401 sin token de sesion', async () => {
      const token = await emitirEntrada();

      await request(contexto.server)
        .post(`/api/entrada/${token}/expirar`)
        .expect(401);
    });

    it('devuelve 404 si la entrada no existe', async () => {
      await request(contexto.server)
        .post('/api/entrada/11111111-1111-4111-8111-111111111111/expirar')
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
      const evento = await crearEvento(contexto.pool, {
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

    it('el organizador sin filtro de evento solo ve las entradas de sus eventos', async () => {
      const response = await request(contexto.server)
        .get('/api/entradas')
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      expect(response.body.entradas.length).toBeGreaterThan(0);
      const eventosDb = await tabla(contexto.pool, 'eventos');
      expect(
        response.body.entradas.every((e: { evento_id: string }) =>
          eventosDb.some(
            (ev) => ev.id === e.evento_id && ev.organizador_id === organizer.id,
          ),
        ),
      ).toBe(true);
    });

    it('filtra por status', async () => {
      const evento = await crearEvento(contexto.pool, {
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
        .expect(200);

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

    it('devuelve 400 si el evento filtrado no es un UUID valido', async () => {
      // ParseUUIDPipe rechaza la basura antes de llegar a la base.
      await request(contexto.server)
        .get('/api/entradas?evento_id=no-existe')
        .set('Cookie', cookieDe(admin))
        .expect(400);
    });

    it('devuelve 403 si el organizador filtra por un evento ajeno', async () => {
      const evento = await crearEvento(contexto.pool, {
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
