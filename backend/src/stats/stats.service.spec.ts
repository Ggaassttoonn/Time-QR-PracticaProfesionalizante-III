// =============================================================================
// ARCHIVO: backend/src/stats/stats.service.spec.ts
// FUNCION: Pruebas unitarias de StatsService (permisos, asistencia e historial).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { StatsService } from './stats.service';
import { AccesosRepository } from './accesos.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Evento, Usuario } from '../common/domain.types';

const ADMIN_ID = 'aaaaaaaa-0000-0000-0000-00000000000a';
const ORGANIZER_ID = 'bbbbbbbb-0000-0000-0000-00000000000b';

function buildUsuario(rol: Usuario['rol'], id = ORGANIZER_ID): Usuario {
  return Usuario.fromRow({
    id,
    email: `${rol}@example.com`,
    password_hash: 'hash',
    nombre: 'Usuario',
    rol,
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  });
}

function buildEvento(): Evento {
  return Evento.fromRow({
    id: 'e1111111-0000-0000-0000-000000000001',
    organizador_id: ORGANIZER_ID,
    nombre: 'Evento de prueba',
    descripcion: null,
    lugar: 'Aula 1',
    fecha_hora: new Date('2030-06-01T18:00:00Z'),
    aforo: 10,
    imagen_url: null,
    ticket_imagen_url: null,
    precio: 0,
    estado: 'publicado',
    tiene_catering: false,
    tiene_estacionamiento: false,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  });
}

describe('StatsService', () => {
  let service: StatsService;
  let eventosRepo: {
    findById: jest.Mock;
    conteoGlobal: jest.Mock;
  };
  let entradasRepo: {
    countByEvento: jest.Mock;
    resumenGlobal: jest.Mock;
  };
  let accesosRepo: { listarPorEvento: jest.Mock };

  beforeEach(async () => {
    eventosRepo = { findById: jest.fn(), conteoGlobal: jest.fn() };
    entradasRepo = { countByEvento: jest.fn(), resumenGlobal: jest.fn() };
    accesosRepo = { listarPorEvento: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        StatsService,
        { provide: EventosRepository, useValue: eventosRepo },
        { provide: EntradasRepository, useValue: entradasRepo },
        { provide: AccesosRepository, useValue: accesosRepo },
      ],
    }).compile();

    service = moduleRef.get(StatsService);
  });

  describe('getEventoStats', () => {
    it('devuelve conteos y asistenciaPct (RF-20)', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.countByEvento.mockResolvedValue({
        emitidas: 10,
        validas: 6,
        usadas: 3,
        expiradas: 1,
      });

      const stats = await service.getEventoStats(
        buildUsuario('organizer'),
        buildEvento().id,
      );

      expect(stats).toEqual({
        emitidas: 10,
        validas: 6,
        usadas: 3,
        expiradas: 1,
        asistenciaPct: 30,
      });
    });

    it('asistenciaPct es 0 sin entradas emitidas', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.countByEvento.mockResolvedValue({
        emitidas: 0,
        validas: 0,
        usadas: 0,
        expiradas: 0,
      });

      const stats = await service.getEventoStats(
        buildUsuario('admin', ADMIN_ID),
        buildEvento().id,
      );

      expect(stats.asistenciaPct).toBe(0);
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.getEventoStats(buildUsuario('admin', ADMIN_ID), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza ForbiddenException si el organizador no es el dueño', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.getEventoStats(
          buildUsuario('organizer', 'cccccccc-0000-0000-0000-00000000000c'),
          buildEvento().id,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('getEventoAccesos', () => {
    it('permite a admin y al organizador dueño (RF-19)', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      accesosRepo.listarPorEvento.mockResolvedValue([]);

      for (const user of [
        buildUsuario('admin', ADMIN_ID),
        buildUsuario('organizer'),
      ]) {
        await expect(
          service.getEventoAccesos(user, buildEvento().id),
        ).resolves.toEqual({ accesos: [] });
      }
    });

    it('niega el historial al staff de otros eventos (no ve operadores ajenos)', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.getEventoAccesos(
          buildUsuario('staff', 'dddddddd-0000-0000-0000-00000000000d'),
          buildEvento().id,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(accesosRepo.listarPorEvento).not.toHaveBeenCalled();
    });

    it('niega el historial a un participant', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.getEventoAccesos(buildUsuario('participant'), buildEvento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(accesosRepo.listarPorEvento).not.toHaveBeenCalled();
    });
  });

  describe('getGlobalStats', () => {
    it('devuelve agregados globales + eventos activos', async () => {
      entradasRepo.resumenGlobal.mockResolvedValue({
        emitidas: 20,
        validas: 12,
        usadas: 6,
        expiradas: 2,
      });
      eventosRepo.conteoGlobal.mockResolvedValue({ total: 5, activos: 3 });

      const stats = await service.getGlobalStats();

      expect(stats).toEqual({
        emitidas: 20,
        validas: 12,
        usadas: 6,
        expiradas: 2,
        asistenciaPct: 30,
        eventosActivos: 3,
        totalEventos: 5,
      });
    });
  });
});
