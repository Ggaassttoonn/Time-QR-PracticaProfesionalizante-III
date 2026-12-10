// =============================================================================
// ARCHIVO: backend/test/app.e2e-spec.ts
// FUNCION: Pruebas e2e generales de la API (/api/time y rutas inexistentes 404).
// =============================================================================
import request from 'supertest';
import { crearBaseDePruebas, cerrarBaseDePruebas } from './support/real-db';
import { createTestApp, TestApp } from './support/test-app';

describe('API (e2e)', () => {
  let contexto: TestApp;

  beforeAll(async () => {
    contexto = await createTestApp(await crearBaseDePruebas());
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  describe('GET /api/time', () => {
    it('responde con el estado del servicio', async () => {
      const response = await request(contexto.app.getHttpServer())
        .get('/api/time')
        .expect(200);

      expect(response.body.service).toBe('time-qr-backend');
      expect(typeof response.body.timestamp).toBe('number');
      expect(Date.parse(response.body.datetime)).not.toBeNaN();
      expect(response.body.timezone).toEqual(expect.any(String));
    });
  });

  describe('rutas inexistentes', () => {
    it('responde 404 con el mensaje de error', async () => {
      const response = await request(contexto.app.getHttpServer())
        .get('/api/no-existe')
        .expect(404);

      expect(response.body.error).toEqual(expect.any(String));
    });
  });

  describe('formato de errores', () => {
    it('devuelve { error } en los 404 de rutas', async () => {
      const response = await request(contexto.app.getHttpServer())
        .post('/api/no-existe')
        .expect(404);

      expect(response.body).toEqual({ error: expect.any(String) });
    });
  });
});
