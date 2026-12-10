// =============================================================================
// ARCHIVO: backend/test/estacionamientos.e2e-spec.ts
// FUNCION: Pruebas e2e del modulo de estacionamientos (CRUD, filtros, cupos e
// ingreso/egreso por codigo QR segun rol).
// =============================================================================
import request from 'supertest';
import { Estacionamiento, Evento, Usuario } from '../src/common/domain.types';
import { Pool } from 'pg';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  crearEvento,
  crearEstacionamiento,
  tabla,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Estacionamientos (e2e)', () => {
  let contexto: TestApp;
  let pool: Pool;
  let admin: Usuario;
  let organizer: Usuario;
  let participant: Usuario;
  let staff: Usuario;
  let eventoConEstacionamiento: Evento;
  let playaNorte: Estacionamiento;
  let playaSur: Estacionamiento;
  let subsuelo: Estacionamiento;

  beforeAll(async () => {
    pool = await crearBaseDePruebas();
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
    participant = await usuarioDe(pool, 'part@example.com');
    staff = await usuarioDe(pool, 'staff@example.com');

    // El alta de playas exige anclarlas a un evento con estacionamiento.
    eventoConEstacionamiento = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Evento con estacionamiento',
      aforo: 100,
      estado: 'publicado',
      tiene_estacionamiento: true,
    });

    playaNorte = (await crearEstacionamiento(pool, {
      nombre: 'Playa Norte',
      lugar: 'Av. Principal 123',
      capacidad: 120,
      ocupados: 35,
      precio: 2500,
      estado: 'disponible',
    })) as unknown as Estacionamiento;
    playaSur = (await crearEstacionamiento(pool, {
      nombre: 'Playa Sur VIP',
      lugar: 'Calle Secundaria 456',
      capacidad: 60,
      ocupados: 60,
      precio: 4000,
      estado: 'lleno',
    })) as unknown as Estacionamiento;
    subsuelo = (await crearEstacionamiento(pool, {
      nombre: 'Subsuelo Cubierto',
      lugar: 'Mismo predio Nivel -1',
      capacidad: 80,
      ocupados: 12,
      precio: 3000,
      estado: 'cerrado',
    })) as unknown as Estacionamiento;
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('GET /api/estacionamientos', () => {
    it('lista todas las playas para un participant', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(3);
    });

    it('lista para staff y organizer con el mismo contenido', async () => {
      for (const usuario of [staff, organizer, admin]) {
        const response = await request(contexto.server)
          .get('/api/estacionamientos')
          .set('Cookie', cookieDe(usuario));

        expect(response.status).toBe(200);
        expect(response.body.estacionamientos).toHaveLength(3);
      }
    });

    it('filtra por estado', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos?estado=lleno')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(1);
      expect(response.body.estacionamientos[0].nombre).toBe('Playa Sur VIP');
    });

    it('filtra por texto de busqueda en nombre', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos?search=subsuelo')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(1);
      expect(response.body.estacionamientos[0].nombre).toBe(
        'Subsuelo Cubierto',
      );
    });

    it('filtra por texto de busqueda en lugar', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos?search=secundaria')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(1);
      expect(response.body.estacionamientos[0].nombre).toBe('Playa Sur VIP');
    });

    it('combina estado y busqueda', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos?estado=disponible&search=playa')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(1);
      expect(response.body.estacionamientos[0].nombre).toBe('Playa Norte');
    });

    it('devuelve lista vacia sin coincidencias', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos?search=inexistente-xyz')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamientos).toHaveLength(0);
    });

    it('exige autenticacion', async () => {
      const response = await request(contexto.server).get(
        '/api/estacionamientos',
      );

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('No autenticado');
    });
  });

  describe('GET /api/estacionamientos/:id', () => {
    it('devuelve una playa por id', async () => {
      const response = await request(contexto.server)
        .get(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.estacionamiento).toMatchObject({
        id: playaNorte.id,
        nombre: 'Playa Norte',
        capacidad: 120,
        ocupados: 35,
        estado: 'disponible',
      });
    });

    it('da 404 si la playa no existe', async () => {
      const response = await request(contexto.server)
        .get('/api/estacionamientos/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Estacionamiento no encontrado');
    });

    it('exige autenticacion', async () => {
      const response = await request(contexto.server).get(
        `/api/estacionamientos/${playaNorte.id}`,
      );

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/estacionamientos', () => {
    it('crea una playa con valores por defecto', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Playa Este',
          lugar: 'Ruta 2 km 10',
          capacidad: 50,
        });

      expect(response.status).toBe(201);
      expect(response.body.estacionamiento).toMatchObject({
        nombre: 'Playa Este',
        lugar: 'Ruta 2 km 10',
        capacidad: 50,
        ocupados: 0,
        precio: 0,
        estado: 'disponible',
      });
      expect(response.body.estacionamiento.id).toEqual(expect.any(String));
    });

    it('crea una playa con todos los campos', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(admin))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Playa Oeste',
          lugar: 'Av. Oeste 999',
          capacidad: 40,
          ocupados: 5,
          precio: 1500,
          estado: 'disponible',
        });

      expect(response.status).toBe(201);
      expect(response.body.estacionamiento).toMatchObject({
        nombre: 'Playa Oeste',
        ocupados: 5,
        precio: 1500,
        estado: 'disponible',
      });
    });

    it('rechaza capacidad 0 o negativa', async () => {
      for (const capacidad of [0, -5]) {
        const response = await request(contexto.server)
          .post('/api/estacionamientos')
          .set('Cookie', cookieDe(organizer))
          .send({
            evento_id: eventoConEstacionamiento.id,
            nombre: 'Invalida',
            lugar: 'Aqui',
            capacidad,
          });

        expect(response.status).toBe(400);
      }
    });

    it('rechaza ocupados mayor que la capacidad', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Sobreocupada',
          lugar: 'Aqui',
          capacidad: 10,
          ocupados: 11,
        });

      expect(response.status).toBe(400);
    });

    it('rechaza precio negativo', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Gratis',
          lugar: 'Aqui',
          capacidad: 10,
          precio: -1,
        });

      expect(response.status).toBe(400);
    });

    it('rechaza estado invalido', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Rara',
          lugar: 'Aqui',
          capacidad: 10,
          estado: 'desconocido',
        });

      expect(response.status).toBe(400);
    });

    it('rechaza campos obligatorios faltantes', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({ nombre: 'Sin lugar ni capacidad' });

      expect(response.status).toBe(400);
    });

    it('un participant no crea playas', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(participant))
        .send({ nombre: 'Intrusa', lugar: 'Aqui', capacidad: 10 });

      expect(response.status).toBe(403);
    });

    it('un staff no crea playas', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(staff))
        .send({ nombre: 'Intrusa', lugar: 'Aqui', capacidad: 10 });

      expect(response.status).toBe(403);
    });

    it('exige autenticacion', async () => {
      const response = await request(contexto.server)
        .post('/api/estacionamientos')
        .send({ nombre: 'Anonima', lugar: 'Aqui', capacidad: 10 });

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /api/estacionamientos/:id', () => {
    it('el organizer edita nombre y precio', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ nombre: 'Playa Norte Renovada', precio: 2800 });

      expect(response.status).toBe(200);
      expect(response.body.estacionamiento).toMatchObject({
        nombre: 'Playa Norte Renovada',
        precio: 2800,
      });
    });

    it('el admin cambia el estado', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${subsuelo.id}`)
        .set('Cookie', cookieDe(admin))
        .send({ estado: 'disponible' });

      expect(response.status).toBe(200);
      expect(response.body.estacionamiento.estado).toBe('disponible');
    });

    it('rechaza ocupados mayor que la capacidad', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${playaSur.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ ocupados: 61 });

      expect(response.status).toBe(400);
    });

    it('rechaza reducir la capacidad por debajo de ocupados', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ capacidad: 1 });

      expect(response.status).toBe(400);
    });

    it('un participant no edita', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(participant))
        .send({ nombre: 'Hackeada' });

      expect(response.status).toBe(403);
    });

    it('un staff no edita', async () => {
      const response = await request(contexto.server)
        .patch(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(staff))
        .send({ nombre: 'Hackeada' });

      expect(response.status).toBe(403);
    });

    it('da 404 si la playa no existe', async () => {
      const response = await request(contexto.server)
        .patch('/api/estacionamientos/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin))
        .send({ nombre: 'Fantasma' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Estacionamiento no encontrado');
    });
  });

  describe('DELETE /api/estacionamientos/:id', () => {
    it('el organizer borra una playa propia del test', async () => {
      const creado = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(organizer))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Temporal',
          lugar: 'Aqui',
          capacidad: 10,
        });

      const id = creado.body.estacionamiento.id as string;

      const response = await request(contexto.server)
        .delete(`/api/estacionamientos/${id}`)
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ id });
      expect(
        (await tabla(pool, 'estacionamientos')).find((e) => e.id === id),
      ).toBeUndefined();
    });

    it('un participant no borra', async () => {
      const response = await request(contexto.server)
        .delete(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(403);
      expect(
        (await tabla(pool, 'estacionamientos')).find(
          (e) => e.id === playaNorte.id,
        ),
      ).toBeDefined();
    });

    it('un staff no borra', async () => {
      const response = await request(contexto.server)
        .delete(`/api/estacionamientos/${playaNorte.id}`)
        .set('Cookie', cookieDe(staff));

      expect(response.status).toBe(403);
    });

    it('da 404 si la playa no existe', async () => {
      const response = await request(contexto.server)
        .delete('/api/estacionamientos/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Estacionamiento no encontrado');
    });

    it('da 404 si la playa ya fue borrada', async () => {
      const creado = await request(contexto.server)
        .post('/api/estacionamientos')
        .set('Cookie', cookieDe(admin))
        .send({
          evento_id: eventoConEstacionamiento.id,
          nombre: 'Efimera',
          lugar: 'Aqui',
          capacidad: 5,
        });

      const id = creado.body.estacionamiento.id as string;

      const primera = await request(contexto.server)
        .delete(`/api/estacionamientos/${id}`)
        .set('Cookie', cookieDe(admin));
      expect(primera.status).toBe(200);

      const segunda = await request(contexto.server)
        .delete(`/api/estacionamientos/${id}`)
        .set('Cookie', cookieDe(admin));
      expect(segunda.status).toBe(404);
      expect(segunda.body.error).toBe('Estacionamiento no encontrado');
    });
  });
});
