// =============================================================================
// ARCHIVO: backend/test/billetera.e2e-spec.ts
// FUNCION: Pruebas e2e de la billetera unificada (/api/billetera) con entradas,
// catering y pases de estacionamiento adquiridos por el participante.
// =============================================================================
import request from 'supertest';
import { Usuario } from '../src/common/domain.types';
import {
  cerrarBaseDePruebas,
  crearBaseDePruebas,
  crearCatering,
  crearEntrada,
  crearEvento,
  crearPago,
  crearUsuario,
} from './support/real-db';
import {
  authCookie,
  createTestApp,
  TestApp,
  tokenPara,
  usuarioDe,
} from './support/test-app';

describe('Billetera (e2e)', () => {
  let contexto: TestApp;
  let organizer: Usuario;
  let participant: Usuario;

  beforeAll(async () => {
    const pool = await crearBaseDePruebas();
    contexto = await createTestApp(pool);

    await crearUsuario(pool, {
      email: 'org-billetera@example.com',
      password: 'clave-segura-123',
      nombre: 'Organizador',
      rol: 'organizer',
    });
    await crearUsuario(pool, {
      email: 'part-billetera@example.com',
      password: 'clave-segura-123',
      nombre: 'Participante',
      rol: 'participant',
    });
    organizer = await usuarioDe(pool, 'org-billetera@example.com');
    participant = await usuarioDe(pool, 'part-billetera@example.com');
  });

  afterAll(async () => {
    await contexto.app.close();
    await cerrarBaseDePruebas(contexto.pool);
  });

  it('muestra la entrada con el nombre de su evento, el QR y el consumo de catering', async () => {
    const pool = contexto.pool;
    const evento = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Recital billetera',
      estado: 'publicado',
    });
    const entrada = await crearEntrada(pool, {
      evento_id: evento.id,
      titular_id: participant.id,
    });
    const catering = await crearCatering(pool, {
      evento_id: evento.id,
      nombre: 'Flan de prueba',
      precio: 800,
    });
    await crearPago(pool, {
      usuario_id: participant.id,
      concepto: 'evento',
      monto: 1500,
      referencia_id: entrada.id as string,
      evento_id: evento.id,
      entrada_id: entrada.id as string,
    });
    await crearPago(pool, {
      usuario_id: participant.id,
      concepto: 'catering',
      monto: 800,
      referencia_id: catering.id as string,
      evento_id: evento.id,
    });

    const response = await request(contexto.server)
      .get('/api/billetera')
      .set('Cookie', authCookie(tokenPara(participant)))
      .expect(200);

    const { entradas, catering: consumos } = response.body.tarjetas;
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({
      nombre: 'Recital billetera',
      eventoId: evento.id,
      status: 'valida',
      monto: 1500,
    });
    expect(entradas[0].qrDataUrl).toMatch(/^data:image\/png;base64,/);

    expect(consumos).toHaveLength(1);
    expect(consumos[0]).toMatchObject({ nombre: 'Flan de prueba', monto: 800 });

    expect(response.body.saldoTotal).toBe(2300);
    expect(response.body.eventosConTicket).toContain(evento.id);
  });

  it('incluye una entrada sin pago asociado con monto 0', async () => {
    const pool = contexto.pool;
    const evento = await crearEvento(pool, {
      organizador_id: organizer.id,
      nombre: 'Evento gratuito',
      estado: 'publicado',
    });
    await crearEntrada(pool, {
      evento_id: evento.id,
      titular_id: participant.id,
    });

    const response = await request(contexto.server)
      .get('/api/billetera')
      .set('Cookie', authCookie(tokenPara(participant)))
      .expect(200);

    const gratuita = response.body.tarjetas.entradas.find(
      (e: { nombre: string }) => e.nombre === 'Evento gratuito',
    );
    expect(gratuita).toMatchObject({
      eventoId: evento.id,
      monto: 0,
      pagoId: '',
    });
  });
});
