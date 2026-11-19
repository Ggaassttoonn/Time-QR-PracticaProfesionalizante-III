import request from 'supertest';
import { cerrarBaseDePruebas, crearBaseDePruebas } from './support/real-db';
import { createTestApp, TestApp } from './support/test-app';

// Regresion: frontend/dist/catering y dist/estacionamientos son carpetas de
// assets. Con redirect por defecto, /catering devolvia 301 a /catering/ y la
// SPA no reconocia la ruta (se mostraba el login).
describe('Rutas de la SPA frente a carpetas de assets (e2e)', () => {
  let contexto: TestApp;
  let pool: Awaited<ReturnType<typeof crearBaseDePruebas>>;

  beforeAll(async () => {
    pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(pool);
  });

  it.each(['/catering', '/estacionamientos'])(
    'GET %s responde el index de la SPA sin redireccionar',
    async (ruta) => {
      const res = await request(contexto.app.getHttpServer()).get(ruta);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/html/);
    },
  );

  it('los assets de esas carpetas siguen sirviendose', async () => {
    const svg = await request(contexto.app.getHttpServer()).get(
      '/catering/platos.svg',
    );
    expect(svg.status).toBe(200);
    expect(svg.headers['content-type']).toMatch(/svg/);
  });
});
