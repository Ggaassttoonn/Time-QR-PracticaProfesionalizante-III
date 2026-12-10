// =============================================================================
// ARCHIVO: backend/src/entradas/entradas.service.spec.ts
// FUNCION: Pruebas unitarias de EntradasService (aforo, roles, uso y expiracion).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { EntradasService } from './entradas.service';
import { EntradasRepository } from './entradas.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { Entrada, Evento, Usuario } from '../common/domain.types';

const ORGANIZER_ID = 'bbbbbbbb-0000-0000-0000-00000000000b';
const OTRO_ORGANIZER_ID = 'cccccccc-0000-0000-0000-00000000000c';
const ADMIN_ID = 'aaaaaaaa-0000-0000-0000-00000000000a';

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

function buildEvento(overrides: Partial<Evento> = {}): Evento {
  return Evento.fromRow({
    id: 'e1111111-0000-0000-0000-000000000001',
    organizador_id: ORGANIZER_ID,
    nombre: 'Evento de prueba',
    descripcion: null,
    lugar: 'Aula 1',
    fecha_hora: new Date('2030-06-01T18:00:00Z'),
    aforo: 2,
    imagen_url: null,
    ticket_imagen_url: null,
    precio: 0,
    estado: 'publicado',
    tiene_catering: false,
    tiene_estacionamiento: false,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

function buildEntrada(overrides: Partial<Entrada> = {}): Entrada {
  return Entrada.fromRow({
    id: 't1111111-0000-0000-0000-000000000001',
    token: 'token-valido',
    evento_id: buildEvento().id,
    titular_id: buildUsuario('participant').id,
    status: 'valida',
    created_at: new Date('2026-01-01T00:00:00Z'),
    expires_at: new Date('2030-01-01T00:00:00Z'),
    used_at: null,
    ...overrides,
  });
}

describe('EntradasService', () => {
  let service: EntradasService;
  let entradasRepo: {
    create: jest.Mock;
    findByToken: jest.Mock;
    list: jest.Mock;
    countByEvento: jest.Mock;
    marcarUsada: jest.Mock;
    expirar: jest.Mock;
  };
  let eventosRepo: { findById: jest.Mock };

  beforeEach(async () => {
    entradasRepo = {
      create: jest.fn(),
      findByToken: jest.fn(),
      list: jest.fn(),
      countByEvento: jest.fn(),
      marcarUsada: jest.fn(),
      expirar: jest.fn(),
    };
    eventosRepo = { findById: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        EntradasService,
        { provide: EntradasRepository, useValue: entradasRepo },
        { provide: EventosRepository, useValue: eventosRepo },
      ],
    }).compile();

    service = moduleRef.get(EntradasService);
  });

  describe('create', () => {
    it('emite una entrada para el usuario autenticado', async () => {
      const usuario = buildUsuario('participant');
      entradasRepo.create.mockResolvedValue(buildEntrada());

      const entrada = await service.create(usuario, buildEvento().id);

      expect(entradasRepo.create).toHaveBeenCalledWith(
        buildEvento().id,
        usuario.id,
      );
      expect(entrada.token).toBe('token-valido');
    });

    it('permite emitir una entrada a un staff', async () => {
      const usuario = buildUsuario(
        'staff',
        'dddddddd-0000-0000-0000-00000000000d',
      );
      entradasRepo.create.mockResolvedValue(
        buildEntrada({ titular_id: usuario.id }),
      );

      const entrada = await service.create(usuario, buildEvento().id);

      expect(entradasRepo.create).toHaveBeenCalledWith(
        buildEvento().id,
        usuario.id,
      );
      expect(entrada.titular_id).toBe(usuario.id);
    });

    it('traduce AFORO_COMPLETO a ConflictException', async () => {
      entradasRepo.create.mockRejectedValue(new Error('AFORO_COMPLETO'));

      await expect(
        service.create(buildUsuario('participant'), buildEvento().id),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('traduce EVENTO_NO_PUBLICADO a ForbiddenException', async () => {
      entradasRepo.create.mockRejectedValue(new Error('EVENTO_NO_PUBLICADO'));

      await expect(
        service.create(buildUsuario('participant'), buildEvento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('repropaga otros errores de base sin traduzcirlos', async () => {
      entradasRepo.create.mockRejectedValue(new Error('ENTRADA_NO_ENCONTRADA'));

      await expect(
        service.create(buildUsuario('participant'), buildEvento().id),
      ).rejects.toThrow('ENTRADA_NO_ENCONTRADA');
      await expect(
        service.create(buildUsuario('participant'), buildEvento().id),
      ).rejects.not.toBeInstanceOf(ConflictException);
    });
  });

  describe('list', () => {
    it('devuelve entradas sin estadisticas si no se filtra por evento', async () => {
      entradasRepo.list.mockResolvedValue([buildEntrada()]);

      const result = await service.list(buildUsuario('admin', ADMIN_ID));

      expect(entradasRepo.list).toHaveBeenCalledWith({
        evento_id: undefined,
        status: undefined,
        organizador_id: undefined,
      });
      expect(result.stats).toBeNull();
      expect(result.entradas).toHaveLength(1);
    });

    it('restringe al organizador a sus propios eventos si no filtra por evento', async () => {
      entradasRepo.list.mockResolvedValue([]);

      await service.list(buildUsuario('organizer'));

      expect(entradasRepo.list).toHaveBeenCalledWith({
        evento_id: undefined,
        status: undefined,
        organizador_id: ORGANIZER_ID,
      });
    });

    it('incluye estadisticas al filtrar por evento', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.list.mockResolvedValue([]);
      entradasRepo.countByEvento.mockResolvedValue({
        emitidas: 5,
        validas: 3,
        usadas: 2,
        expiradas: 0,
      });

      const result = await service.list(
        buildUsuario('admin', ADMIN_ID),
        buildEvento().id,
      );

      expect(result.stats).toEqual({
        emitidas: 5,
        validas: 3,
        usadas: 2,
        expiradas: 0,
      });
    });

    it('filtra por estado de entrada', async () => {
      entradasRepo.list.mockResolvedValue([]);

      await service.list(buildUsuario('admin', ADMIN_ID), undefined, 'usada');

      expect(entradasRepo.list).toHaveBeenCalledWith({
        evento_id: undefined,
        status: 'usada',
        organizador_id: undefined,
      });
    });

    it('lanza NotFoundException si el evento filtrado no existe', async () => {
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.list(buildUsuario('admin', ADMIN_ID), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(entradasRepo.list).not.toHaveBeenCalled();
    });

    it('lanza ForbiddenException si el organizador no es el dueño', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.list(buildUsuario('organizer', OTRO_ORGANIZER_ID), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(entradasRepo.list).not.toHaveBeenCalled();
    });

    it('permite al organizador dueño ver las entradas de su evento', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.list.mockResolvedValue([]);

      await expect(
        service.list(buildUsuario('organizer'), 'e1'),
      ).resolves.toBeDefined();
    });
  });

  describe('findByToken', () => {
    it('devuelve la entrada con el nombre del evento', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(buildEvento());

      const entrada = await service.findByToken('token-valido');

      expect(entrada.eventName).toBe('Evento de prueba');
    });

    it('lanza NotFoundException si el token no existe', async () => {
      entradasRepo.findByToken.mockResolvedValue(null);

      await expect(service.findByToken('inexistente')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('devuelve eventName vacio si el evento fue eliminado', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(null);

      const entrada = await service.findByToken('token-valido');

      expect(entrada.eventName).toBe('');
    });
  });

  describe('usar', () => {
    it('marca la entrada como usada y devuelve el nombre del evento', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      entradasRepo.marcarUsada.mockResolvedValue({
        entrada: buildEntrada({ status: 'usada', used_at: new Date() }),
        yaEstabaUsada: false,
      });
      eventosRepo.findById.mockResolvedValue(buildEvento());

      const entrada = await service.usar(
        buildUsuario('staff', 'dddddddd-0000-0000-0000-00000000000d'),
        'token-valido',
      );

      expect(entradasRepo.marcarUsada).toHaveBeenCalledWith(
        buildEntrada().id,
        'dddddddd-0000-0000-0000-00000000000d',
      );
      expect(entrada.status).toBe('usada');
      expect(entrada.eventName).toBe('Evento de prueba');
    });

    it('permite el uso por admin, organizer y staff', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      entradasRepo.marcarUsada.mockResolvedValue({
        entrada: buildEntrada({ status: 'usada' }),
        yaEstabaUsada: false,
      });
      eventosRepo.findById.mockResolvedValue(buildEvento());

      for (const rol of ['admin', 'organizer', 'staff'] as const) {
        await expect(
          service.usar(buildUsuario(rol), 'token-valido'),
        ).resolves.toBeDefined();
      }
    });

    it('niega el uso a un participant', async () => {
      await expect(
        service.usar(buildUsuario('participant'), 'token-valido'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(entradasRepo.findByToken).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si el token no existe', async () => {
      entradasRepo.findByToken.mockResolvedValue(null);

      await expect(
        service.usar(buildUsuario('staff'), 'token-inexistente'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('niega el uso a un organizador ajeno al evento', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.usar(
          buildUsuario('organizer', OTRO_ORGANIZER_ID),
          'token-valido',
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(entradasRepo.marcarUsada).not.toHaveBeenCalled();
    });

    it('niega el uso si el evento esta cancelado', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ estado: 'cancelado' }),
      );

      await expect(
        service.usar(buildUsuario('staff'), 'token-valido'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(entradasRepo.marcarUsada).not.toHaveBeenCalled();
    });
  });

  describe('expirar', () => {
    it('expira la entrada y devuelve el nombre del evento', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.expirar.mockResolvedValue({
        entrada: buildEntrada({ status: 'expirada' }),
        yaEstabaUsada: false,
      });

      const entrada = await service.expirar(
        buildUsuario('admin', ADMIN_ID),
        'token-valido',
      );

      expect(entradasRepo.expirar).toHaveBeenCalledWith(
        buildEntrada().id,
        ADMIN_ID,
      );
      expect(entrada.status).toBe('expirada');
      expect(entrada.eventName).toBe('Evento de prueba');
    });

    it('niega la expiracion a un staff', async () => {
      await expect(
        service.expirar(buildUsuario('staff'), 'token-valido'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(entradasRepo.findByToken).not.toHaveBeenCalled();
    });

    it('lanza ForbiddenException si el organizador no es el dueño', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(buildEvento());

      await expect(
        service.expirar(buildUsuario('organizer', OTRO_ORGANIZER_ID), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(entradasRepo.expirar).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si el token no existe', async () => {
      entradasRepo.findByToken.mockResolvedValue(null);

      await expect(
        service.expirar(buildUsuario('admin', ADMIN_ID), 'token-inexistente'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza NotFoundException si el evento de la entrada ya no existe', async () => {
      entradasRepo.findByToken.mockResolvedValue(buildEntrada());
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.expirar(buildUsuario('admin', ADMIN_ID), 'token-valido'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza ConflictException sin pisar el estado si la entrada ya estaba usada', async () => {
      entradasRepo.findByToken.mockResolvedValue(
        buildEntrada({ status: 'usada' }),
      );
      eventosRepo.findById.mockResolvedValue(buildEvento());
      entradasRepo.expirar.mockResolvedValue({
        entrada: buildEntrada({ status: 'usada', used_at: new Date() }),
        yaEstabaUsada: true,
      });

      await expect(
        service.expirar(buildUsuario('admin', ADMIN_ID), 'token-valido'),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
