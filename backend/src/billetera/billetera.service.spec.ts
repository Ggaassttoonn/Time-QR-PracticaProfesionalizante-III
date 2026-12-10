// =============================================================================
// ARCHIVO: backend/src/billetera/billetera.service.spec.ts
// FUNCION: Pruebas unitarias de BilleteraService y saldoDeTicketsActivos.
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { BilleteraService, saldoDeTicketsActivos } from './billetera.service';
import { PagosRepository } from '../pagos/pagos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { CateringRepository } from '../catering/catering.repository';
import { EstacionamientosRepository } from '../estacionamientos/estacionamientos.repository';
import { QrService } from '../qr/qr.service';
import {
  Catering,
  Entrada,
  Estacionamiento,
  Evento,
  Pago,
  Usuario,
} from '../common/domain.types';

describe('BilleteraService', () => {
  let service: BilleteraService;
  let pagosRepo: { listAprobadosByUsuarioConRelaciones: jest.Mock };
  let entradasRepo: { listConEventoByTitular: jest.Mock };
  let cateringRepo: { findByIds: jest.Mock };
  let estRepo: { findByIds: jest.Mock; findByEventoIds: jest.Mock };

  beforeEach(async () => {
    pagosRepo = { listAprobadosByUsuarioConRelaciones: jest.fn() };
    entradasRepo = { listConEventoByTitular: jest.fn() };
    cateringRepo = { findByIds: jest.fn() };
    estRepo = { findByIds: jest.fn(), findByEventoIds: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        BilleteraService,
        { provide: PagosRepository, useValue: pagosRepo },
        { provide: EntradasRepository, useValue: entradasRepo },
        { provide: CateringRepository, useValue: cateringRepo },
        { provide: EstacionamientosRepository, useValue: estRepo },
        {
          provide: QrService,
          useValue: {
            buildEntradaUrl: (origin: string, token: string) =>
              `${origin}/entrada/${token}`,
            buildCateringConsumoUrl: (origin: string, id: string) =>
              `${origin}/catering/${id}`,
            buildEstacionamientoConsumoUrl: (origin: string, id: string) =>
              `${origin}/est/${id}`,
            buildEstacionamientoLugarUrl: (origin: string, id: string) =>
              `${origin}/lugar/${id}`,
            generateDataUrl: jest
              .fn()
              .mockResolvedValue('data:image/png;base64,QR'),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(BilleteraService);
  });

  it('resuelve entradas, catering y estacionamientos en consultas en lote sin N+1', async () => {
    const user = Usuario.fromRow({
      id: 'u-1',
      rol: 'participant',
      activo: true,
    });
    const evento = Evento.fromRow({ id: 'ev-1', nombre: 'Tech Conf' });
    const entrada1 = Entrada.fromRow({
      id: 'en-1',
      token: 'tok-1',
      evento_id: 'ev-1',
      titular_id: 'u-1',
      status: 'valida',
      created_at: new Date('2026-01-01T00:00:00Z'),
      expires_at: new Date('2030-01-01T00:00:00Z'),
      evento,
    });
    const catId = '11111111-1111-4111-8111-111111111111';
    const estId = '22222222-2222-4222-8222-222222222222';

    const pagoEntrada = Pago.fromRow({
      id: 'p-1',
      concepto: 'evento',
      entrada_id: 'en-1',
      evento_id: 'ev-1',
      usuario_id: 'u-1',
      monto: 1500,
      estado: 'aprobado',
      usado_at: null,
      created_at: new Date('2026-01-02T00:00:00Z'),
      entrada: entrada1,
      evento,
    });
    const pagoCatering = Pago.fromRow({
      id: 'p-2',
      concepto: 'catering',
      referencia_id: catId,
      evento_id: 'ev-1',
      usuario_id: 'u-1',
      monto: 500,
      estado: 'aprobado',
      usado_at: null,
      created_at: new Date('2026-01-02T00:00:00Z'),
    });
    const pagoEst = Pago.fromRow({
      id: 'p-3',
      concepto: 'estacionamiento',
      referencia_id: estId,
      evento_id: 'ev-1',
      usuario_id: 'u-1',
      monto: 800,
      estado: 'aprobado',
      usado_at: null,
      created_at: new Date('2026-01-02T00:00:00Z'),
    });

    pagosRepo.listAprobadosByUsuarioConRelaciones.mockResolvedValue([
      pagoEntrada,
      pagoCatering,
      pagoEst,
    ]);
    entradasRepo.listConEventoByTitular.mockResolvedValue([entrada1]);
    cateringRepo.findByIds.mockResolvedValue([
      Catering.fromRow({
        id: catId,
        nombre: 'Combo VIP',
        categoria: 'Bebidas',
      }),
    ]);
    estRepo.findByIds.mockResolvedValue([
      Estacionamiento.fromRow({
        id: estId,
        nombre: 'Sector A',
        lugar: 'Subsuelo',
      }),
    ]);
    estRepo.findByEventoIds.mockResolvedValue([]);

    const res = await service.obtener(user, 'http://localhost:5173');

    expect(pagosRepo.listAprobadosByUsuarioConRelaciones).toHaveBeenCalledTimes(
      1,
    );
    expect(entradasRepo.listConEventoByTitular).toHaveBeenCalledTimes(1);
    expect(cateringRepo.findByIds).toHaveBeenCalledTimes(1);
    expect(cateringRepo.findByIds).toHaveBeenCalledWith([catId]);
    expect(estRepo.findByIds).toHaveBeenCalledTimes(1);
    expect(estRepo.findByIds).toHaveBeenCalledWith([estId]);

    expect(res.saldoTotal).toBe(2800);
    expect(res.tarjetas.entradas).toHaveLength(1);
    expect(res.tarjetas.catering).toHaveLength(1);
    expect(res.tarjetas.estacionamiento).toHaveLength(1);
  });
});

describe('saldoDeTicketsActivos', () => {
  it('suma solo los tickets activos y excluye usados, expirados y cancelados', () => {
    const total = saldoDeTicketsActivos([
      { monto: 10000, status: 'valida' },
      { monto: 2500 },
      { monto: 7000, status: 'usada' },
      { monto: 4000, status: 'expirada' },
      { monto: 3000, status: 'cancelada' },
    ]);
    expect(total).toBe(12500);
  });

  it('devuelve 0 cuando no hay tickets activos', () => {
    expect(saldoDeTicketsActivos([{ monto: 5000, status: 'usada' }])).toBe(0);
    expect(saldoDeTicketsActivos([])).toBe(0);
  });
});
