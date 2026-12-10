// =============================================================================
// ARCHIVO: backend/src/pagos/pagos.service.spec.ts
// FUNCION: Pruebas unitarias de PagosService (preferencias, firma HMAC y estados).
// =============================================================================
/// <reference types="jest" />
import { createHmac } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { PagosService } from './pagos.service';
import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Pago } from '../common/domain.types';

function buildPago(overrides: Partial<Pago> = {}): Pago {
  return Pago.fromRow({
    id: 'p1111111-0000-0000-0000-000000000001',
    concepto: 'evento',
    referencia_id: 'e1111111-0000-0000-0000-000000000001',
    evento_id: 'e1111111-0000-0000-0000-000000000001',
    usuario_id: 'u1111111-0000-0000-0000-000000000001',
    entrada_id: null,
    monto: 1000,
    estado: 'pendiente',
    mp_preference_id: 'pref-1',
    mp_payment_id: null,
    mp_refund_id: null,
    reembolsado_at: null,
    detalle: null,
    usado_at: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

describe('PagosService webhook', () => {
  let service: PagosService;
  let pagosRepo: jest.Mocked<PagosRepository>;
  let webhookRepo: jest.Mocked<WebhookNotificacionesRepository>;
  let eventosRepo: jest.Mocked<EventosRepository>;
  let entradasRepo: jest.Mocked<EntradasRepository>;
  let marcarAprobadoMock: jest.Mock;
  let marcarRechazadoMock: jest.Mock;
  let entradaCreateMock: jest.Mock;

  beforeEach(async () => {
    marcarAprobadoMock = jest.fn();
    marcarRechazadoMock = jest.fn();
    entradaCreateMock = jest
      .fn()
      .mockResolvedValue({ id: 'ent-1', token: 'tok-1', status: 'valida' });
    pagosRepo = {
      findById: jest.fn(),
      setPreference: jest.fn(),
      marcarAprobado: marcarAprobadoMock,
      marcarRechazado: marcarRechazadoMock,
      create: jest.fn(),
      findByMpPaymentId: jest.fn(),
      findLatestByUsuarioYReferencia: jest.fn().mockResolvedValue(null),
      transaction: jest.fn((fn) => fn({})),
      lockPendienteConClient: jest.fn(),
      marcarAprobadoConClient: jest.fn(),
      marcarRechazadoConClient: jest.fn(),
    } as any;
    // La confirmacion del pago ahora corre dentro de una transaccion
    // (ver PagosService.finalizar); en los tests delegamos a los mocks
    // "sin client" para no tener que simular un PoolClient real.
    (pagosRepo as any).transaction = jest.fn((fn: any) => fn({} as any));
    (pagosRepo as any).lockPendienteConClient = jest.fn(
      (_client: any, id: string) => pagosRepo.findById(id),
    );
    (pagosRepo as any).marcarAprobadoConClient = jest.fn(
      (
        _client: any,
        id: string,
        entradaId: string | null,
        mpPaymentId: string | null,
      ) => pagosRepo.marcarAprobado(id, entradaId as any, mpPaymentId),
    );
    (pagosRepo as any).marcarRechazadoConClient = jest.fn(
      (
        _client: any,
        id: string,
        mpPaymentId: string | null,
        detalle: string | null,
      ) => pagosRepo.marcarRechazado(id, mpPaymentId, detalle),
    );
    webhookRepo = {
      registrar: jest.fn().mockResolvedValue(undefined),
      marcarProcesada: jest.fn().mockResolvedValue(undefined),
    } as any;
    eventosRepo = {} as any;
    entradasRepo = {
      create: entradaCreateMock,
      findById: jest.fn(),
    } as any;
    (entradasRepo as any).crearConClient = jest.fn(
      (_client: any, eventoId: string, titularId: string) =>
        entradasRepo.create(eventoId, titularId),
    );

    const module = await Test.createTestingModule({
      providers: [
        PagosService,
        { provide: PagosRepository, useValue: pagosRepo },
        { provide: WebhookNotificacionesRepository, useValue: webhookRepo },
        { provide: EventosRepository, useValue: eventosRepo },
        { provide: EntradasRepository, useValue: entradasRepo },
      ],
    }).compile();

    service = module.get(PagosService);
    // Force sandbox off by setting env
    process.env.MP_MODE = 'real';
    process.env.MP_ACCESS_TOKEN = 'TEST-TOKEN';
  });

  afterEach(() => {
    delete process.env.MP_MODE;
    delete process.env.MP_ACCESS_TOKEN;
    delete process.env.MP_WEBHOOK_SECRET;
    (global as any).fetch = undefined;
  });

  it('responde ok en sandbox', async () => {
    process.env.MP_MODE = 'sandbox';
    delete process.env.MP_ACCESS_TOKEN;
    const res = await service.webhook(
      { type: 'payment', data: { id: '123' } },
      {},
    );
    expect(res).toEqual({ ok: true });
  });

  it('ignora notificacion sin payment id', async () => {
    (global as any).fetch = jest.fn();
    const res = await service.webhook({ type: 'payment' }, {});
    expect(res).toEqual({ ok: true });
    expect((global as any).fetch).not.toHaveBeenCalled();
  });

  it('idempotente: pago ya aprobado no reprocesa', async () => {
    const pago = buildPago({ estado: 'aprobado' });
    pagosRepo.findById.mockResolvedValue(pago);
    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: '999',
        status: 'approved',
        external_reference: pago.id,
        transaction_amount: 1000,
        currency_id: 'ARS',
      }),
    });
    const res = await service.webhook(
      { type: 'payment', data: { id: '999' } },
      {},
    );
    expect(res).toEqual({ ok: true });
    expect(entradaCreateMock).not.toHaveBeenCalled();
    expect(marcarAprobadoMock).not.toHaveBeenCalled();
  });

  it('aprueba y crea entrada cuando todo coincide', async () => {
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    pagosRepo.marcarAprobado.mockResolvedValue({
      ...pago,
      estado: 'aprobado',
    } as any);
    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: '999',
        status: 'approved',
        external_reference: pago.id,
        transaction_amount: 1000,
        currency_id: 'ARS',
      }),
    });
    const res = await service.webhook(
      { type: 'payment', data: { id: '999' } },
      {},
    );
    expect(res).toEqual({ ok: true });
    expect(entradaCreateMock).toHaveBeenCalledWith(
      pago.evento_id,
      pago.usuario_id,
    );
    expect(marcarAprobadoMock).toHaveBeenCalled();
  });

  it('rechaza si importe no coincide', async () => {
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    pagosRepo.marcarRechazado.mockResolvedValue({
      ...pago,
      estado: 'rechazado',
    } as any);
    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: '999',
        status: 'approved',
        external_reference: pago.id,
        transaction_amount: 500,
        currency_id: 'ARS',
      }),
    });
    const res = await service.webhook(
      { type: 'payment', data: { id: '999' } },
      {},
    );
    expect(res).toEqual({ ok: true });
    expect(marcarRechazadoMock).toHaveBeenCalled();
    expect(entradaCreateMock).not.toHaveBeenCalled();
  });

  it('valida firma estricta cuando hay secreto', async () => {
    process.env.MP_WEBHOOK_SECRET = 'secret123';
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    (global as any).fetch = jest.fn();
    await expect(
      service.webhook({ type: 'payment', data: { id: '999' } }, {}),
    ).rejects.toThrow();
  });

  it('acepta firma valida calculada con el data.id de la query string', async () => {
    process.env.MP_WEBHOOK_SECRET = 'secret123';
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    pagosRepo.marcarAprobado.mockResolvedValue({
      ...pago,
      estado: 'aprobado',
    } as any);
    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: '999',
        status: 'approved',
        external_reference: pago.id,
        transaction_amount: 1000,
        currency_id: 'ARS',
      }),
    });

    const ts = '1700000000';
    const requestId = 'req-1';
    const manifest = `id:999;request-id:${requestId};ts:${ts};`;
    const v1 = createHmac('sha256', 'secret123').update(manifest).digest('hex');

    const res = await service.webhook(
      { type: 'payment', data: { id: '999' } },
      { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId },
      { 'data.id': '999' },
    );
    expect(res).toEqual({ ok: true });
    expect(marcarAprobadoMock).toHaveBeenCalled();
  });

  it('rechaza firma calculada con el id del body si no coincide con data.id de la query', async () => {
    process.env.MP_WEBHOOK_SECRET = 'secret123';
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    (global as any).fetch = jest.fn();

    const ts = '1700000000';
    const requestId = 'req-1';
    // Firma calculada (incorrectamente) con el id del body en vez del data.id real de la query.
    const manifest = `id:999;request-id:${requestId};ts:${ts};`;
    const v1 = createHmac('sha256', 'secret123').update(manifest).digest('hex');

    await expect(
      service.webhook(
        { type: 'payment', data: { id: '999' } },
        { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': requestId },
        { 'data.id': '12345' },
      ),
    ).rejects.toThrow();
  });
});
