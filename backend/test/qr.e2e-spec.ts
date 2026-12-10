// =============================================================================
// ARCHIVO: backend/test/qr.e2e-spec.ts
// FUNCION: Pruebas e2e de generacion de imagenes QR y lector unificado en puerta
// para entradas, catering, estacionamientos y sesiones de QR-login.
// =============================================================================
import request from 'supertest';
import { Evento, Usuario } from '../src/common/domain.types';
import {
  crearBaseDePruebas,
  cerrarBaseDePruebas,
  crearUsuario,
  crearEvento,
  crearCatering,
  crearEstacionamiento,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  extractCookie,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Logica de QR en Backend (e2e)', () => {
  let contexto: TestApp;
  let admin: Usuario;
  let organizer: Usuario;
  let staff: Usuario;
  let participant: Usuario;
  let eventoPublicado: Evento;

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
      email: 'staff@example.com',
      password: 'clave-segura-123',
      rol: 'staff',
    });
    await crearUsuario(pool, {
      email: 'part@example.com',
      password: 'clave-segura-123',
      rol: 'participant',
    });

    admin = await usuarioDe(pool, 'admin@example.com');
    organizer = await usuarioDe(pool, 'org@example.com');
    staff = await usuarioDe(pool, 'staff@example.com');
    participant = await usuarioDe(pool, 'part@example.com');

    eventoPublicado = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Festival Time QR',
      aforo: 20,
      estado: 'publicado',
    });
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  const cookieDe = (usuario: Usuario) => authCookie(tokenPara(usuario));

  describe('QR de Entradas (/api/entrada/:token/qr)', () => {
    let entradaToken: string;

    beforeAll(async () => {
      const res = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      entradaToken = res.body.entrada.token;
    });

    it('devuelve JSON con qrDataUrl, svg, url y datos de la entrada', async () => {
      const res = await request(contexto.server)
        .get(`/api/entrada/${entradaToken}/qr`)
        .expect(200);

      expect(res.body.token).toBe(entradaToken);
      expect(res.body.status).toBe('valida');
      expect(res.body.eventName).toBe('Festival Time QR');
      expect(res.body.url).toContain(`/entrada/${entradaToken}`);
      expect(res.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
      expect(res.body.svg).toContain('<svg');
    });

    it('devuelve imagen PNG cuando se solicita format=png', async () => {
      const res = await request(contexto.server)
        .get(`/api/entrada/${entradaToken}/qr?format=png`)
        .expect(200);

      expect(res.headers['content-type']).toContain('image/png');
      expect(Buffer.isBuffer(res.body)).toBe(true);
    });

    it('devuelve imagen SVG cuando se solicita format=svg', async () => {
      const res = await request(contexto.server)
        .get(`/api/entrada/${entradaToken}/qr?format=svg`)
        .expect(200);

      expect(res.headers['content-type']).toContain('image/svg+xml');
      const svgText = Buffer.isBuffer(res.body)
        ? res.body.toString('utf8')
        : res.text;
      expect(svgText).toContain('<svg');
    });

    it('devuelve 404 si el token de entrada no existe', async () => {
      await request(contexto.server)
        .get('/api/entrada/11111111-1111-4111-8111-111111111111/qr')
        .expect(404);
    });
  });

  describe('QR de Login (/api/qr-login/:id/qr y POST approve)', () => {
    it('genera el QR de la sesion de login y permite aprobarla por POST con Bearer JWT', async () => {
      const creada = await request(contexto.server)
        .post('/api/qr-login')
        .expect(201);

      const qrToken = new URLSearchParams(
        new URL(creada.body.approveUrl).hash.slice(1),
      ).get('token') as string;

      const qrRes = await request(contexto.server)
        .get(`/api/qr-login/${creada.body.id}/qr`)
        .set('X-QR-Login-Token', `${qrToken}`)
        .expect(200);

      expect(qrRes.body.id).toBe(creada.body.id);
      expect(qrRes.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
      expect(qrRes.body.svg).toContain('<svg');

      const approveRes = await request(contexto.server)
        .post(`/api/qr-login/${creada.body.id}/approve`)
        .set('Authorization', `Bearer ${tokenPara(participant)}`)
        .send({ token: qrToken })
        .expect(200);

      expect(approveRes.body).toEqual({
        ok: true,
        id: creada.body.id,
        status: 'approved',
        expiresAt: expect.any(String),
      });

      const pollRes = await request(contexto.server)
        .get(`/api/qr-login/${creada.body.id}`)
        .set('X-QR-Login-Token', `${qrToken}`)
        .expect(200);

      expect(pollRes.body.status).toBe('approved');
      expect(extractCookie(pollRes, 'token')).toMatch(/^token=.+/);
    });
  });

  describe('QR de Estacionamientos (/api/estacionamientos/:id/qr y validar-qr)', () => {
    let playaId: string;

    beforeAll(async () => {
      const playa = await crearEstacionamiento(contexto.pool, {
        nombre: 'Playa Central',
        lugar: 'Acceso 1',
        capacidad: 2,
        ocupados: 1,
        precio: 3000,
        estado: 'disponible',
      });
      playaId = String(playa.id);
    });

    it('genera el QR del estacionamiento', async () => {
      const res = await request(contexto.server)
        .get(`/api/estacionamientos/${playaId}/qr`)
        .set('Cookie', cookieDe(participant))
        .expect(200);

      expect(res.body.estacionamiento.id).toBe(playaId);
      expect(res.body.libres).toBe(1);
      expect(res.body.url).toContain(`/estacionamientos/${playaId}`);
      expect(res.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it('valida el QR de ingreso y pasa a lleno al completar capacidad', async () => {
      const res = await request(contexto.server)
        .post(`/api/estacionamientos/${playaId}/validar-qr`)
        .set('Cookie', cookieDe(staff))
        .send({ accion: 'ingreso' })
        .expect(200);

      expect(res.body.accion).toBe('ingreso');
      expect(res.body.libres).toBe(0);
      expect(res.body.estacionamiento.ocupados).toBe(2);
      expect(res.body.estacionamiento.estado).toBe('lleno');
    });

    it('devuelve 409 al intentar ingresar cuando ya esta lleno', async () => {
      await request(contexto.server)
        .post(`/api/estacionamientos/${playaId}/validar-qr`)
        .set('Cookie', cookieDe(staff))
        .send({ accion: 'ingreso' })
        .expect(409);
    });

    it('valida el QR de egreso y vuelve a estar disponible', async () => {
      const res = await request(contexto.server)
        .post(`/api/estacionamientos/${playaId}/validar-qr`)
        .set('Cookie', cookieDe(staff))
        .send({ accion: 'egreso' })
        .expect(200);

      expect(res.body.accion).toBe('egreso');
      expect(res.body.libres).toBe(1);
      expect(res.body.estacionamiento.ocupados).toBe(1);
      expect(res.body.estacionamiento.estado).toBe('disponible');
    });
  });

  describe('QR de Catering (/api/catering/:id/qr y validar-qr)', () => {
    let cateringId: string;

    beforeAll(async () => {
      const item = await crearCatering(contexto.pool, {
        evento_id: eventoPublicado.id,
        categoria: 'Bebidas',
        nombre: 'Combo Hidratacion',
        precio: 2500,
        activo: true,
      });
      cateringId = String(item.id);
    });

    it('genera el QR del item de catering', async () => {
      const res = await request(contexto.server)
        .get(`/api/catering/${cateringId}/qr`)
        .set('Cookie', cookieDe(participant))
        .expect(200);

      expect(res.body.catering.id).toBe(cateringId);
      expect(res.body.eventName).toBe('Festival Time QR');
      expect(res.body.url).toContain(`/catering/${cateringId}`);
      expect(res.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    });

    it('valida el QR de catering en puerta por staff', async () => {
      const res = await request(contexto.server)
        .post(`/api/catering/${cateringId}/validar-qr`)
        .set('Cookie', cookieDe(staff))
        .expect(200);

      expect(res.body.valid).toBe(true);
      expect(res.body.catering.id).toBe(cateringId);
      expect(res.body.eventName).toBe('Festival Time QR');
      expect(res.body.operadorId).toBe(staff.id);
    });
  });

  describe('Escaneo y verificacion unificada (/api/qr/generar, /api/qr/verificar y /api/qr/escanear)', () => {
    it('genera un QR personalizado en /api/qr/generar', async () => {
      const res = await request(contexto.server)
        .post('/api/qr/generar')
        .set('Cookie', cookieDe(admin))
        .send({ text: 'https://timeqr.app/promo', width: 280 })
        .expect(200);

      expect(res.body.text).toBe('https://timeqr.app/promo');
      expect(res.body.qrDataUrl).toMatch(/^data:image\/png;base64,/);
      expect(res.body.svg).toContain('<svg');
    });

    it('verifica y escanea una entrada a partir de su URL de QR en puerta', async () => {
      const creada = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);
      const qrUrl = `http://localhost:5173/entrada/${creada.body.entrada.token}`;

      const verificacion = await request(contexto.server)
        .post('/api/qr/verificar')
        .send({ code: qrUrl })
        .expect(200);

      expect(verificacion.body.type).toBe('entrada');
      expect(verificacion.body.valid).toBe(true);
      expect(verificacion.body.status).toBe('valida');

      const escaneo = await request(contexto.server)
        .post('/api/qr/escanear')
        .set('Cookie', cookieDe(staff))
        .send({ code: qrUrl })
        .expect(200);

      expect(escaneo.body.type).toBe('entrada');
      expect(escaneo.body.valid).toBe(true);
      expect(escaneo.body.status).toBe('usada');
    });

    it('rechaza el escaneo en puerta si el rol es participant', async () => {
      const creada = await request(contexto.server)
        .post(`/api/eventos/${eventoPublicado.id}/entradas`)
        .set('Cookie', cookieDe(participant))
        .expect(201);

      await request(contexto.server)
        .post('/api/qr/escanear')
        .set('Cookie', cookieDe(participant))
        .send({ code: creada.body.entrada.token })
        .expect(403);
    });
  });
});
