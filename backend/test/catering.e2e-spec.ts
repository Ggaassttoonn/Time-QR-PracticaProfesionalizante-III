// =============================================================================
// ARCHIVO: backend/test/catering.e2e-spec.ts
// FUNCION: Pruebas e2e del modulo de catering (CRUD, visibilidad por rol y QR).
// =============================================================================
import request from 'supertest';
import { Catering, Evento, Usuario } from '../src/common/domain.types';
import { Pool } from 'pg';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  crearEvento,
  crearCatering,
  tabla,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Catering (e2e)', () => {
  let contexto: TestApp;
  let pool: Pool;
  let admin: Usuario;
  let organizer: Usuario;
  let otroOrganizer: Usuario;
  let participant: Usuario;
  let staff: Usuario;
  let eventoPublicado: Evento;
  let eventoBorrador: Evento;
  let eventoAjeno: Evento;
  let itemPublicado: Catering;
  let itemInactivo: Catering;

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
      nombre: 'Show con catering',
      estado: 'publicado',
      tiene_catering: true,
    });
    eventoBorrador = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Borrador con catering',
      estado: 'borrador',
      tiene_catering: true,
    });
    eventoAjeno = await crearEvento(pool, {
      organizador_id: otroOrganizer.id,
      nombre: 'Evento ajeno publicado',
      estado: 'publicado',
      tiene_catering: true,
    });

    itemPublicado = (await crearCatering(pool, {
      evento_id: eventoPublicado.id,
      categoria: 'Platos',
      nombre: 'Milanesas con pure',
      precio: 4500,
    })) as unknown as Catering;
    itemInactivo = (await crearCatering(pool, {
      evento_id: eventoPublicado.id,
      categoria: 'Postres',
      nombre: 'Flan casero',
      precio: 2200,
      activo: false,
    })) as unknown as Catering;
    await crearCatering(pool, {
      evento_id: eventoBorrador.id,
      nombre: 'Empanadas de carne',
      precio: 3500,
    });
    await crearCatering(pool, {
      evento_id: eventoAjeno.id,
      nombre: 'Cerveza artesanal',
      precio: 6000,
    });
    // Item inactivo de un evento ajeno: solo el admin debe verlo en el catalogo.
    await crearCatering(pool, {
      evento_id: eventoAjeno.id,
      nombre: 'Barra premium',
      precio: 12000,
      activo: false,
    });
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('GET /api/eventos/:id/catering', () => {
    it('devuelve solo los items activos de un evento publicado', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      expect(response.body.catering).toHaveLength(1);
      expect(response.body.catering[0].nombre).toBe('Milanesas con pure');
    });

    it('el owner ve tambien los items inactivos de su evento', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);
      expect(response.body.catering).toHaveLength(2);
    });

    it('el staff no ve items inactivos', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(staff));

      expect(response.status).toBe(200);
      expect(response.body.catering).toHaveLength(1);
    });

    it('el admin ve todo, activo o inactivo', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(200);
      expect(response.body.catering).toHaveLength(2);
    });

    it('el owner lee el catering de su evento en borrador', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoBorrador.id}/catering`)
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);
      expect(response.body.catering).toHaveLength(1);
    });

    it('un participante no lee el catering de un evento en borrador', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoBorrador.id}/catering`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('No autorizado');
    });

    it('un organizador ajeno no lee el catering de un borrador', async () => {
      const response = await request(contexto.server)
        .get(`/api/eventos/${eventoBorrador.id}/catering`)
        .set('Cookie', cookieDe(otroOrganizer));

      expect(response.status).toBe(403);
    });

    it('da 404 si el evento no existe', async () => {
      const response = await request(contexto.server)
        .get('/api/eventos/11111111-1111-4111-8111-111111111111/catering')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Evento no encontrado');
    });

    it('exige autenticacion', async () => {
      const response = await request(contexto.server).get(
        `/api/eventos/${eventoPublicado.id}/catering`,
      );

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('No autenticado');
    });
  });

  describe('POST /api/eventos/:id/catering', () => {
    it('crea un item activo por defecto', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({
          categoria: 'Bebidas',
          nombre: 'Gaseosa 500ml',
          descripcion: 'Por persona',
          precio: 1500,
        });

      expect(response.status).toBe(201);
      expect(response.body.catering).toMatchObject({
        evento_id: eventoPublicado.id,
        categoria: 'Bebidas',
        nombre: 'Gaseosa 500ml',
        precio: 1500,
        activo: true,
      });
      expect(response.body.catering.id).toEqual(expect.any(String));
    });

    it('permite crear inactivo', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({
          categoria: 'Otro',
          nombre: 'Wifi temporal',
          precio: 0,
          activo: false,
        });

      expect(response.status).toBe(201);
      expect(response.body.catering.activo).toBe(false);
    });

    it('rechaza precio negativo', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({ categoria: 'Platos', nombre: 'Gratis', precio: -1 });

      expect(response.status).toBe(400);
    });

    it('rechaza campos obligatorios faltantes', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({ categoria: 'Platos' });

      expect(response.status).toBe(400);
    });

    it('el admin crea en el evento de otro organizador', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoAjeno.id}/catering`)
        .set('Cookie', cookieDe(admin))
        .send({ categoria: 'Platos', nombre: 'Menu ejecutivo', precio: 9000 });

      expect(response.status).toBe(201);
      expect(response.body.catering.evento_id).toBe(eventoAjeno.id);
    });

    it('un organizador no crea en el evento de otro', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoAjeno.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({ categoria: 'Platos', nombre: 'Intruso', precio: 1 });

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('No autorizado');
    });

    it('un participante no crea catering', async () => {
      const response = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(participant))
        .send({ categoria: 'Platos', nombre: 'No permitido', precio: 1 });

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/catering (catalogo)', () => {
    it('el participante solo ve catering activo de eventos publicados', async () => {
      const response = await request(contexto.server)
        .get('/api/catering')
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(200);
      const nombres = response.body.catering.map((c: Catering) => c.nombre);
      expect(nombres).toContain('Milanesas con pure');
      expect(nombres).toContain('Cerveza artesanal');
      expect(nombres).not.toContain('Flan casero');
      expect(nombres).not.toContain('Empanadas de carne');
    });

    it('el staff ve el mismo catalogo que el participante', async () => {
      const response = await request(contexto.server)
        .get('/api/catering')
        .set('Cookie', cookieDe(staff));

      expect(response.status).toBe(200);
      const nombres = response.body.catering.map((c: Catering) => c.nombre);
      expect(nombres).toContain('Milanesas con pure');
      expect(nombres).not.toContain('Flan casero');
      expect(nombres).not.toContain('Empanadas de carne');
    });

    it('el organizador ve su catering inactivo y el publicado de otros', async () => {
      const response = await request(contexto.server)
        .get('/api/catering')
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);
      const nombres = response.body.catering.map((c: Catering) => c.nombre);
      expect(nombres).toContain('Flan casero');
      expect(nombres).toContain('Empanadas de carne');
      expect(nombres).toContain('Cerveza artesanal');
      expect(nombres).not.toContain('Barra premium');
    });

    it('el admin ve el catalogo completo', async () => {
      const response = await request(contexto.server)
        .get('/api/catering')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(200);
      const nombres = response.body.catering.map((c: Catering) => c.nombre);
      expect(nombres).toContain('Flan casero');
      expect(nombres).toContain('Empanadas de carne');
      expect(nombres).toContain('Menu ejecutivo');
      expect(nombres).toContain('Barra premium');
    });

    it('filtra por categoria', async () => {
      const response = await request(contexto.server)
        .get('/api/catering?categoria=Platos')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(200);
      expect(response.body.catering.length).toBeGreaterThan(0);
      expect(
        response.body.catering.every((c: Catering) => c.categoria === 'Platos'),
      ).toBe(true);
    });

    it('filtra por evento_id', async () => {
      const response = await request(contexto.server)
        .get(`/api/catering?evento_id=${eventoPublicado.id}`)
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(200);
      expect(response.body.catering.length).toBeGreaterThan(0);
      expect(
        response.body.catering.every(
          (c: Catering) => c.evento_id === eventoPublicado.id,
        ),
      ).toBe(true);
    });

    it('da 403 al participante si pide el evento en borrador', async () => {
      const response = await request(contexto.server)
        .get(`/api/catering?evento_id=${eventoBorrador.id}`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(403);
    });
  });

  describe('PATCH /api/catering/:id', () => {
    it('el owner reactiva un item', async () => {
      const response = await request(contexto.server)
        .patch(`/api/catering/${itemInactivo.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ activo: true });

      expect(response.status).toBe(200);
      expect(response.body.catering.activo).toBe(true);
    });

    it('el owner edita nombre y precio', async () => {
      const response = await request(contexto.server)
        .patch(`/api/catering/${itemPublicado.id}`)
        .set('Cookie', cookieDe(organizer))
        .send({ nombre: 'Milanesas con pure y queso', precio: 5200 });

      expect(response.status).toBe(200);
      expect(response.body.catering).toMatchObject({
        nombre: 'Milanesas con pure y queso',
        precio: 5200,
        categoria: 'Platos',
      });
    });

    it('un organizador ajeno no edita', async () => {
      const response = await request(contexto.server)
        .patch(`/api/catering/${itemPublicado.id}`)
        .set('Cookie', cookieDe(otroOrganizer))
        .send({ precio: 1 });

      expect(response.status).toBe(403);
    });

    it('un participante no edita', async () => {
      const response = await request(contexto.server)
        .patch(`/api/catering/${itemPublicado.id}`)
        .set('Cookie', cookieDe(participant))
        .send({ precio: 1 });

      expect(response.status).toBe(403);
    });

    it('da 404 si el item no existe', async () => {
      const response = await request(contexto.server)
        .patch('/api/catering/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin))
        .send({ precio: 1 });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Catering no encontrado');
    });
  });

  describe('DELETE /api/catering/:id', () => {
    it('el owner borra su item', async () => {
      const creado = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/catering`)
        .set('Cookie', cookieDe(organizer))
        .send({
          categoria: 'Transporte',
          nombre: 'Traslado ida y vuelta',
          precio: 5000,
        });

      const id = creado.body.catering.id;

      const response = await request(contexto.server)
        .delete(`/api/catering/${id}`)
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ id });
      expect(
        (await tabla(pool, 'catering')).find((c) => c.id === id),
      ).toBeUndefined();
    });

    it('un organizador ajeno no borra', async () => {
      const response = await request(contexto.server)
        .delete(`/api/catering/${itemPublicado.id}`)
        .set('Cookie', cookieDe(otroOrganizer));

      expect(response.status).toBe(403);
      expect(
        (await tabla(pool, 'catering')).find((c) => c.id === itemPublicado.id),
      ).toBeDefined();
    });

    it('un participante no borra', async () => {
      const response = await request(contexto.server)
        .delete(`/api/catering/${itemPublicado.id}`)
        .set('Cookie', cookieDe(participant));

      expect(response.status).toBe(403);
    });

    it('da 404 si el item no existe', async () => {
      const response = await request(contexto.server)
        .delete('/api/catering/11111111-1111-4111-8111-111111111111')
        .set('Cookie', cookieDe(admin));

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Catering no encontrado');
    });

    it('da 404 si el item ya fue borrado', async () => {
      const creado = await crearCatering(pool, {
        evento_id: eventoPublicado.id,
        categoria: 'Platos',
        nombre: 'Temporal',
        precio: 1000,
        activo: true,
      });
      const id = creado.id as string;

      const response = await request(contexto.server)
        .delete(`/api/catering/${id}`)
        .set('Cookie', cookieDe(organizer));

      expect(response.status).toBe(200);

      const segundo = await request(contexto.server)
        .delete(`/api/catering/${id}`)
        .set('Cookie', cookieDe(organizer));

      expect(segundo.status).toBe(404);
      expect(segundo.body.error).toBe('Catering no encontrado');
    });
  });
});
