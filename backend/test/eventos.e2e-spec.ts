// =============================================================================
// ARCHIVO: backend/test/eventos.e2e-spec.ts
// FUNCION: Pruebas e2e del modulo de eventos (CRUD, fechas futuras, visibilidad
// por rol, publicar/cancelar, subida de imagenes y bloqueo de borrado).
// =============================================================================
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { Usuario } from '../src/common/domain.types';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  crearEvento,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

const EVENTO_VALIDO = {
  nombre: 'Concierto de prueba',
  lugar: 'Parque central',
  fecha_hora: '2030-06-01T18:00:00Z',
  aforo: 2,
};

const UPLOADS = path.join(process.cwd(), 'uploads');
const archivosIniciales = () =>
  fs.existsSync(UPLOADS) ? new Set(fs.readdirSync(UPLOADS)) : new Set<string>();

describe('Eventos (e2e)', () => {
  let contexto: TestApp;
  let admin: Usuario;
  let organizer: Usuario;
  let otroOrganizer: Usuario;
  let participant: Usuario;
  let staff: Usuario;
  let previos: Set<string>;

  beforeAll(async () => {
    previos = archivosIniciales();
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
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
    // las pruebas de imagen escriben en backend/uploads: borrar solo los png
    // de portada que dejaron estas pruebas (mismo patron que genera el
    // endpoint), sin tocar archivos reales del proyecto ni los que escriben
    // otros specs, que corren en paralelo en otros workers
    const patronPortada = /^\d+-[a-f0-9]{12}\.png$/;
    for (const archivo of fs.existsSync(UPLOADS)
      ? fs.readdirSync(UPLOADS)
      : []) {
      if (!previos.has(archivo) && patronPortada.test(archivo)) {
        fs.rmSync(path.join(UPLOADS, archivo), { force: true });
      }
    }
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('autenticacion de la ruta', () => {
    it('GET /api/eventos devuelve 401 sin token', async () => {
      await request(contexto.server).get('/api/eventos').expect(401);
    });

    it('POST /api/eventos devuelve 401 sin token', async () => {
      await request(contexto.server)
        .post('/api/eventos')
        .send(EVENTO_VALIDO)
        .expect(401);
    });

    it('GET /api/eventos devuelve 401 con token invalido', async () => {
      await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', authCookie('token-invalido'))
        .expect(401);
    });
  });

  describe('POST /api/eventos', () => {
    it('crea el evento en estado borrador con el organizador autenticado', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send(EVENTO_VALIDO)
        .expect(201);

      expect(response.body.evento).toEqual(
        expect.objectContaining({
          nombre: EVENTO_VALIDO.nombre,
          lugar: EVENTO_VALIDO.lugar,
          aforo: EVENTO_VALIDO.aforo,
          estado: 'borrador',
          organizador_id: organizer.id,
        }),
      );
    });

    it('acepta descripcion e imagen_url opcionales', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({
          ...EVENTO_VALIDO,
          descripcion: 'Con gospel',
          imagen_url: '/x.png',
        })
        .expect(201);

      expect(response.body.evento.descripcion).toBe('Con gospel');
      expect(response.body.evento.imagen_url).toBe('/x.png');
    });

    it('devuelve 403 para participant y staff', async () => {
      for (const usuario of [participant, staff]) {
        await request(contexto.server)
          .post('/api/eventos')
          .set('Cookie', cookieDe(usuario))
          .send(EVENTO_VALIDO)
          .expect(403);
      }
    });

    it('devuelve 400 con aforo 0', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, aforo: 0 })
        .expect(400);

      expect(response.body.error).toContain('aforo debe ser mayor a 0');
    });

    it('devuelve 400 con aforo negativo', async () => {
      await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, aforo: -5 })
        .expect(400);
    });

    it('devuelve 400 con aforo no entero', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, aforo: 'muchos' })
        .expect(400);

      expect(response.body.error).toContain('aforo debe ser un entero');
    });

    it('devuelve 400 con fecha_hora no ISO-8601', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, fecha_hora: '01/06/2030' })
        .expect(400);

      expect(response.body.error).toContain('fecha_hora invalida');
    });

    it('devuelve 400 si faltan nombre o lugar', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ fecha_hora: EVENTO_VALIDO.fecha_hora, aforo: 5 })
        .expect(400);

      expect(response.body.error).toEqual(expect.any(String));
    });

    it('devuelve 400 si el body esta vacio', async () => {
      await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({})
        .expect(400);
    });

    it('devuelve 400 con fecha y hora en el pasado', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, fecha_hora: '2020-01-01T10:00:00Z' })
        .expect(400);

      expect(response.body.error).toBe('La fecha y hora deben ser futuras');
    });

    it('ignora un estado enviado por el cliente (siempre borrador)', async () => {
      const response = await request(contexto.server)
        .post('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .send({ ...EVENTO_VALIDO, estado: 'publicado' })
        .expect(201);

      expect(response.body.evento.estado).toBe('borrador');
    });
  });

  describe('GET /api/eventos', () => {
    beforeAll(async () => {
      await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Evento publicado',
        estado: 'publicado',
      });
      await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Borrador propio',
        estado: 'borrador',
      });
      await crearEvento(contexto.pool, {
        organizador_id: otroOrganizer.id,
        nombre: 'Borrador ajeno',
        estado: 'borrador',
      });
    });

    it('el participant solo ve los eventos publicados', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', cookieDe(participant))
        .expect(200);

      const nombres = response.body.eventos.map(
        (e: { nombre: string }) => e.nombre,
      );
      expect(nombres).toContain('Evento publicado');
      expect(nombres).not.toContain('Borrador propio');
      expect(nombres).not.toContain('Borrador ajeno');
    });

    it('el staff solo ve los eventos publicados', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', cookieDe(staff))
        .expect(200);

      expect(response.body.eventos).toHaveLength(1);
    });

    it('el organizer ve los publicados y sus propios borradores', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      const nombres = response.body.eventos.map(
        (e: { nombre: string }) => e.nombre,
      );
      expect(nombres).toContain('Evento publicado');
      expect(nombres).toContain('Borrador propio');
      expect(nombres).not.toContain('Borrador ajeno');
    });

    it('el admin ve todos los eventos, incluidos los ajenos y en borrador', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      const nombres = response.body.eventos.map(
        (e: { nombre: string }) => e.nombre,
      );
      expect(nombres).toContain('Evento publicado');
      expect(nombres).toContain('Borrador propio');
      expect(nombres).toContain('Borrador ajeno');
    });

    it('filtra por estado=publicado', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos?estado=publicado')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.eventos).toHaveLength(1);
      expect(response.body.eventos[0].nombre).toBe('Evento publicado');
    });

    it('ignora un estado desconocido en vez de fallar', async () => {
      const sinFiltro = await request(contexto.server)
        .get('/api/eventos')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      const response = await request(contexto.server)
        .get('/api/eventos?estado=inventado')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      expect(response.body.eventos).toHaveLength(sinFiltro.body.eventos.length);
    });

    it('ordena por fecha_hora ascendente', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos?estado=publicado')
        .set('Cookie', cookieDe(admin))
        .expect(200);

      const fechas = response.body.eventos.map((e: { fecha_hora: string }) =>
        new Date(e.fecha_hora).getTime(),
      );
      expect(fechas).toEqual([...fechas].sort((a, b) => a - b));
    });
  });

  describe('GET /api/eventos/:id', () => {
    it('devuelve el evento publicado', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Evento consultable',
        estado: 'publicado',
      });

      const response = await request(contexto.server)
        .get(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(participant))
        .expect(200);

      expect(response.body.evento.nombre).toBe('Evento consultable');
    });

    it('devuelve 404 si el evento no existe', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin))
        .expect(404);

      expect(response.body.error).toBe('Evento no encontrado');
    });

    it('devuelve 403 al participant si el evento es borrador', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Borrador privado',
        estado: 'borrador',
      });

      await request(contexto.server)
        .get(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(participant))
        .expect(403);
    });

    it('devuelve 403 a un organizador que no es el dueño del borrador', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Borrador de otro',
        estado: 'borrador',
      });

      await request(contexto.server)
        .get(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);
    });
  });

  describe('PATCH /api/eventos/:id', () => {
    let evento: { id: string };

    beforeEach(async () => {
      evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        nombre: 'Evento editable',
        estado: 'publicado',
      });
    });

    it('actualiza los campos enviados', async () => {
      const response = await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ nombre: 'Nombre nuevo', aforo: 30 })
        .expect(200);

      expect(response.body.evento.nombre).toBe('Nombre nuevo');
      expect(response.body.evento.aforo).toBe(30);
    });

    it('el admin puede editar eventos ajenos', async () => {
      const response = await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(admin))
        .send({ lugar: 'Sala B' })
        .expect(200);

      expect(response.body.evento.lugar).toBe('Sala B');
    });

    it('devuelve 403 a un organizador ajeno', async () => {
      await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(otroOrganizer))
        .send({ nombre: 'Robado' })
        .expect(403);
    });

    it('devuelve 403 al participant', async () => {
      await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(participant))
        .send({ nombre: 'No permitido' })
        .expect(403);
    });

    it('devuelve 400 con aforo 0 en la edicion', async () => {
      const response = await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ aforo: 0 })
        .expect(400);

      expect(response.body.error).toContain('aforo debe ser mayor a 0');
    });

    it('devuelve 400 con fecha_hora invalida en la edicion', async () => {
      await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ fecha_hora: 'ayer' })
        .expect(400);
    });

    it('devuelve 404 si el evento no existe', async () => {
      await request(contexto.server)
        .patch('/api/eventos/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin))
        .send({ nombre: 'X' })
        .expect(404);
    });

    it('acepta un body vacio sin romper el evento', async () => {
      const response = await request(contexto.server)
        .patch(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({})
        .expect(200);

      expect(response.body.evento.nombre).toBe('Evento editable');
    });
  });

  describe('POST /api/eventos/:id/publicar', () => {
    it('publica un borrador propio (200)', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'borrador',
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/publicar`)
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      expect(response.body.evento.estado).toBe('publicado');
    });

    it('devuelve 400 al publicar un evento ya publicado', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'publicado',
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/publicar`)
        .set('Cookie', cookieDe(organizer))
        .expect(400);

      expect(response.body.error).toBe(
        'Solo se puede publicar un evento en borrador',
      );
    });

    it('devuelve 400 al publicar un evento cancelado', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'cancelado',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/publicar`)
        .set('Cookie', cookieDe(organizer))
        .expect(400);
    });

    it('devuelve 403 al participant', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'borrador',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/publicar`)
        .set('Cookie', cookieDe(participant))
        .expect(403);
    });

    it('devuelve 404 si el evento no existe', async () => {
      await request(contexto.server)
        .post('/api/eventos/11111111-1111-4111-8111-111111111111/publicar')
        .set('Cookie', cookieDe(admin))
        .expect(404);
    });
  });

  describe('POST /api/eventos/:id/cancelar', () => {
    it('cancela un evento publicado (200)', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'publicado',
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/cancelar`)
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      expect(response.body.evento.estado).toBe('cancelado');
    });

    it('devuelve 400 al cancelar un borrador', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'borrador',
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/cancelar`)
        .set('Cookie', cookieDe(organizer))
        .expect(400);

      expect(response.body.error).toBe(
        'Solo se puede cancelar un evento publicado',
      );
    });

    it('devuelve 403 a un organizador ajeno', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'publicado',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/cancelar`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);
    });

    it('devuelve 403 al staff (RNF-04: rol verificado en el guard)', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'publicado',
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/cancelar`)
        .set('Cookie', cookieDe(staff))
        .expect(403);
    });
  });

  describe('POST /api/eventos/:id/imagen', () => {
    it('devuelve 403 al participant', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/imagen`)
        .set('Cookie', cookieDe(participant))
        .attach('imagen', Buffer.from('contenido'), 'foto.png')
        .expect(403);
    });

    it('devuelve 400 si no se envia archivo', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/imagen`)
        .set('Cookie', cookieDe(organizer))
        .expect(400);

      expect(response.body.error).toBe(
        'Debe enviar un archivo de imagen, GIF o video',
      );
    });

    it('devuelve 400 con un tipo de archivo no permitido', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/imagen`)
        .set('Cookie', cookieDe(organizer))
        .attach('imagen', Buffer.from('texto plano'), 'documento.txt')
        .expect(400);

      expect(response.body.error).toContain('Solo se permiten im');
    });

    it('acepta una imagen PNG y guarda la URL', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      const response = await request(contexto.server)
        .post(`/api/eventos/${evento.id}/imagen`)
        .set('Cookie', cookieDe(organizer))
        .attach('imagen', Buffer.from('89504e470d0a1a0a', 'hex'), 'foto.png')
        .expect(201);

      expect(response.body.evento.imagen_url).toMatch(
        /^\/api\/uploads\/\d+-[a-f0-9]{12}\.png$/,
      );
    });
  });

  describe('DELETE /api/eventos/:id', () => {
    it('borra un evento sin entradas', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      await request(contexto.server)
        .delete(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(organizer))
        .expect(200);

      await request(contexto.server)
        .get(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(admin))
        .expect(404);
    });

    it('devuelve 400 si el evento tiene entradas emitidas', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
        estado: 'publicado',
      });
      await request(contexto.server)
        .post(`/api/eventos/${evento.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      const response = await request(contexto.server)
        .delete(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(admin))
        .expect(400);

      expect(response.body.error).toBe(
        'No se puede borrar: el evento tiene entradas emitidas',
      );
    });

    it('devuelve 403 al participant', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      await request(contexto.server)
        .delete(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(participant))
        .expect(403);
    });

    it('devuelve 403 a un organizador ajeno', async () => {
      const evento = await crearEvento(contexto.pool, {
        organizador_id: organizer.id,
      });

      await request(contexto.server)
        .delete(`/api/eventos/${evento.id}`)
        .set('Cookie', cookieDe(otroOrganizer))
        .expect(403);
    });
  });
});
