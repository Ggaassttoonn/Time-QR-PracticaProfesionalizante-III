/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { PagosService } from './pagos.service';
import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Pago, Usuario } from '../common/domain.types';

function buildPago(overrides: Partial<Pago> = {}): Pago {
  return {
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
    detalle: null,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('PagosService webhook', () => {
  let service: PagosService;
  let pagosRepo: jest.Mocked<PagosRepository>;
  let webhookRepo: jest.Mocked<WebhookNotificacionesRepository>;
  let eventosRepo: jest.Mocked<EventosRepository>;
  let entradasRepo: jest.Mocked<EntradasRepository>;

  beforeEach(async () => {
    pagosRepo = {
      findById: jest.fn(),
      setPreference: jest.fn(),
      marcarAprobado: jest.fn(),
      marcarRechazado: jest.fn(),
      create: jest.fn(),
      findByMpPaymentId: jest.fn(),
    } as any;
    webhookRepo = {
      registrar: jest.fn().mockResolvedValue(undefined),
      marcarProcesada: jest.fn().mockResolvedValue(undefined),
    } as any;
    eventosRepo = {} as any;
    entradasRepo = {
      create: jest.fn().mockResolvedValue({ id: 'ent-1', token: 'tok-1', status: 'valida' }),
      findById: jest.fn(),
    } as any;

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
    const res = await service.webhook({ type: 'payment', data: { id: '123' } }, {});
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
    const res = await service.webhook({ type: 'payment', data: { id: '999' } }, {});
    expect(res).toEqual({ ok: true });
    expect(entradasRepo.create).not.toHaveBeenCalled();
    expect(pagosRepo.marcarAprobado).not.toHaveBeenCalled();
  });

  it('aprueba y crea entrada cuando todo coincide', async () => {
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    pagosRepo.marcarAprobado.mockResolvedValue({ ...pago, estado: 'aprobado' } as any);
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
    const res = await service.webhook({ type: 'payment', data: { id: '999' } }, {});
    expect(res).toEqual({ ok: true });
    expect(entradasRepo.create).toHaveBeenCalledWith(pago.evento_id, pago.usuario_id);
    expect(pagosRepo.marcarAprobado).toHaveBeenCalled();
  });

  it('rechaza si importe no coincide', async () => {
    const pago = buildPago();
    pagosRepo.findById.mockResolvedValue(pago);
    pagosRepo.marcarRechazado.mockResolvedValue({ ...pago, estado: 'rechazado' } as any);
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
    const res = await service.webhook({ type: 'payment', data: { id: '999' } }, {});
    expect(res).toEqual({ ok: true });
    expect(pagosRepo.marcarRechazado).toHaveBeenCalled();
    expect(entradasRepo.create).not.toHaveBeenCalled();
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
});
