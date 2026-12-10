// =============================================================================
// ARCHIVO: backend/src/catering/catering.service.spec.ts
// FUNCION: Pruebas unitarias de CateringService (visibilidad, permisos y CRUD).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CateringService } from './catering.service';
import { CateringRepository } from './catering.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { Catering, Evento, Usuario } from '../common/domain.types';

const ORGANIZER_ID = 'bbbbbbbb-0000-0000-0000-00000000000b';
const OTRO_ORGANIZER_ID = 'cccccccc-0000-0000-0000-00000000000c';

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
    aforo: 100,
    imagen_url: null,
    ticket_imagen_url: null,
    precio: 0,
    estado: 'publicado',
    tiene_catering: true,
    tiene_estacionamiento: false,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

function buildCatering(overrides: Partial<Catering> = {}): Catering {
  return Catering.fromRow({
    id: 'c1111111-0000-0000-0000-000000000001',
    evento_id: buildEvento().id,
    categoria: 'Platos',
    nombre: 'Milanesas con pure',
    descripcion: null,
    precio: '4500.00',
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

describe('CateringService', () => {
  let service: CateringService;
  let cateringRepo: {
    create: jest.Mock;
    findById: jest.Mock;
    listByEvento: jest.Mock;
    list: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };
  let eventosRepo: { findById: jest.Mock };

  beforeEach(async () => {
    cateringRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      listByEvento: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };
    eventosRepo = { findById: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CateringService,
        { provide: CateringRepository, useValue: cateringRepo },
        { provide: EventosRepository, useValue: eventosRepo },
      ],
    }).compile();

    service = moduleRef.get(CateringService);
  });

  describe('listByEvento', () => {
    it('devuelve el catering de un evento publicado para cualquier usuario', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      const catering = [buildCatering()];
      cateringRepo.listByEvento.mockResolvedValue(catering);

      const result = await service.listByEvento(
        buildUsuario('participant'),
        buildEvento().id,
      );

      expect(result).toEqual(catering);
      expect(cateringRepo.listByEvento).toHaveBeenCalledWith(
        buildEvento().id,
        false,
      );
    });

    it('oculta los items inactivos a quien no gestiona el evento', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.listByEvento.mockResolvedValue([]);

      await service.listByEvento(buildUsuario('participant'), buildEvento().id);

      expect(cateringRepo.listByEvento).toHaveBeenCalledWith(
        buildEvento().id,
        false,
      );
    });

    it('incluye los items inactivos para el organizador dueno', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.listByEvento.mockResolvedValue([]);

      await service.listByEvento(buildUsuario('organizer'), buildEvento().id);

      expect(cateringRepo.listByEvento).toHaveBeenCalledWith(
        buildEvento().id,
        true,
      );
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.listByEvento(buildUsuario('participant'), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cateringRepo.listByEvento).not.toHaveBeenCalled();
    });

    it('lanza ForbiddenException si el evento es borrador ajeno', async () => {
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ estado: 'borrador', organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.listByEvento(buildUsuario('participant'), buildEvento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.listByEvento).not.toHaveBeenCalled();
    });

    it('lanza ForbiddenException si el evento esta cancelado y no lo gestiona', async () => {
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ estado: 'cancelado' }),
      );

      await expect(
        service.listByEvento(buildUsuario('participant'), buildEvento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.listByEvento).not.toHaveBeenCalled();
    });
  });

  describe('list', () => {
    it('lista el catalogo global delegando el filtro por rol en el repositorio', async () => {
      const catering = [buildCatering()];
      cateringRepo.list.mockResolvedValue(catering);
      const usuario = buildUsuario('participant');

      const result = await service.list(usuario);

      expect(result).toEqual(catering);
      expect(cateringRepo.list).toHaveBeenCalledWith({
        evento_id: undefined,
        categoria: undefined,
        rol: 'participant',
        organizador_id: usuario.id,
      });
    });

    it('filtra por categoria', async () => {
      cateringRepo.list.mockResolvedValue([]);
      const usuario = buildUsuario('participant');

      await service.list(usuario, undefined, 'Postres');

      expect(cateringRepo.list).toHaveBeenCalledWith({
        evento_id: undefined,
        categoria: 'Postres',
        rol: 'participant',
        organizador_id: usuario.id,
      });
    });

    it('pasa el rol del organizador para que vea tambien su catering inactivo', async () => {
      cateringRepo.list.mockResolvedValue([]);
      const usuario = buildUsuario('organizer');

      await service.list(usuario);

      expect(cateringRepo.list).toHaveBeenCalledWith(
        expect.objectContaining({
          rol: 'organizer',
          organizador_id: usuario.id,
        }),
      );
    });

    it('valida el evento cuando se filtra por evento_id', async () => {
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.list(buildUsuario('participant'), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cateringRepo.list).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    const dto = {
      categoria: 'Platos',
      nombre: 'Milanesas con pure',
      precio: 4500,
    };

    it('crea un item para el organizador dueno', async () => {
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.create.mockResolvedValue(buildCatering());

      const result = await service.create(
        buildUsuario('organizer'),
        buildEvento().id,
        dto,
      );

      expect(result).toEqual(buildCatering());
      expect(cateringRepo.create).toHaveBeenCalledWith(buildEvento().id, {
        categoria: 'Platos',
        nombre: 'Milanesas con pure',
        descripcion: null,
        precio: 4500,
        activo: undefined,
        imagen_url: null,
      });
    });

    it('permite a un admin crear sobre cualquier evento', async () => {
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );
      cateringRepo.create.mockResolvedValue(buildCatering());

      await service.create(buildUsuario('admin'), buildEvento().id, dto);

      expect(cateringRepo.create).toHaveBeenCalled();
    });

    it('no permite crear a un staff', async () => {
      await expect(
        service.create(buildUsuario('staff'), buildEvento().id, dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.create).not.toHaveBeenCalled();
    });

    it('no permite crear a un participant', async () => {
      await expect(
        service.create(buildUsuario('participant'), buildEvento().id, dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.create).not.toHaveBeenCalled();
    });

    it('no permite crear sobre un evento ajeno', async () => {
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.create(buildUsuario('organizer'), buildEvento().id, dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.create).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      eventosRepo.findById.mockResolvedValue(null);

      await expect(
        service.create(buildUsuario('organizer'), 'no-existe', dto),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cateringRepo.create).not.toHaveBeenCalled();
    });

    it('lanza ConflictException si el evento no tiene catering habilitado', async () => {
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ tiene_catering: false }),
      );

      await expect(
        service.create(buildUsuario('organizer'), buildEvento().id, dto),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(cateringRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('actualiza un item de un evento propio', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.update.mockResolvedValue(
        buildCatering({ nombre: 'Nuevo nombre' }),
      );

      const result = await service.update(
        buildUsuario('organizer'),
        buildCatering().id,
        { nombre: 'Nuevo nombre' },
      );

      expect(result).toEqual(buildCatering({ nombre: 'Nuevo nombre' }));
      expect(cateringRepo.update).toHaveBeenCalledWith(buildCatering().id, {
        categoria: undefined,
        nombre: 'Nuevo nombre',
        descripcion: undefined,
        precio: undefined,
        activo: undefined,
      });
    });

    it('lanza NotFoundException si el item no existe', async () => {
      cateringRepo.findById.mockResolvedValue(null);

      await expect(
        service.update(buildUsuario('organizer'), 'no-existe', {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cateringRepo.update).not.toHaveBeenCalled();
    });

    it('no permite actualizar un item de un evento ajeno', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.update(buildUsuario('organizer'), buildCatering().id, {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.update).not.toHaveBeenCalled();
    });

    it('no permite actualizar a un staff', async () => {
      await expect(
        service.update(buildUsuario('staff'), buildCatering().id, {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.findById).not.toHaveBeenCalled();
    });

    it('traduce CATERING_NO_ENCONTRADO del repositorio a NotFoundException', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.update.mockRejectedValue(
        new Error('CATERING_NO_ENCONTRADO'),
      );

      await expect(
        service.update(buildUsuario('organizer'), buildCatering().id, {
          activo: false,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('propaga otros errores del repositorio sin convertir', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.update.mockRejectedValue(new Error('FALLA_DE_BASE'));

      await expect(
        service.update(buildUsuario('organizer'), buildCatering().id, {
          activo: false,
        }),
      ).rejects.toThrow('FALLA_DE_BASE');
    });
  });

  describe('remove', () => {
    it('borra un item de un evento propio', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.remove.mockResolvedValue(undefined);

      const result = await service.remove(
        buildUsuario('organizer'),
        buildCatering().id,
      );

      expect(result).toEqual({ id: buildCatering().id });
      expect(cateringRepo.remove).toHaveBeenCalledWith(buildCatering().id);
    });

    it('lanza NotFoundException si el item no existe', async () => {
      cateringRepo.findById.mockResolvedValue(null);

      await expect(
        service.remove(buildUsuario('organizer'), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cateringRepo.remove).not.toHaveBeenCalled();
    });

    it('no permite borrar un item de un evento ajeno', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.remove(buildUsuario('organizer'), buildCatering().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.remove).not.toHaveBeenCalled();
    });

    it('no permite borrar a un participant', async () => {
      await expect(
        service.remove(buildUsuario('participant'), buildCatering().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cateringRepo.findById).not.toHaveBeenCalled();
    });

    it('traduce CATERING_NO_ENCONTRADO del repositorio a NotFoundException', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.remove.mockRejectedValue(
        new Error('CATERING_NO_ENCONTRADO'),
      );

      await expect(
        service.remove(buildUsuario('organizer'), buildCatering().id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('propaga otros errores del repositorio sin convertir', async () => {
      cateringRepo.findById.mockResolvedValue(buildCatering());
      eventosRepo.findById.mockResolvedValue(buildEvento());
      cateringRepo.remove.mockRejectedValue(new Error('FALLA_DE_BASE'));

      await expect(
        service.remove(buildUsuario('organizer'), buildCatering().id),
      ).rejects.toThrow('FALLA_DE_BASE');
    });
  });
});
