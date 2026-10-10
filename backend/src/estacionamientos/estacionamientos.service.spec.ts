/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { EstacionamientosRepository } from './estacionamientos.repository';
import { Estacionamiento, Usuario } from '../common/domain.types';

function buildUsuario(rol: Usuario['rol']): Usuario {
  return {
    id: `${rol}-id-0000-0000-000000000000`,
    email: `${rol}@example.com`,
    password_hash: 'hash',
    nombre: 'Usuario',
    rol,
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  };
}

function buildEstacionamiento(
  overrides: Partial<Estacionamiento> = {},
): Estacionamiento {
  return {
    id: 'e1111111-0000-0000-0000-000000000001',
    nombre: 'Playa Norte',
    lugar: 'Av. Principal 123',
    capacidad: 120,
    ocupados: 35,
    precio: '2500.00',
    estado: 'disponible',
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('EstacionamientosService', () => {
  let service: EstacionamientosService;
  let repo: {
    create: jest.Mock;
    findById: jest.Mock;
    list: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      findById: jest.fn(),
      list: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        EstacionamientosService,
        { provide: EstacionamientosRepository, useValue: repo },
      ],
    }).compile();

    service = moduleRef.get(EstacionamientosService);
  });

  describe('list', () => {
    it('devuelve todas las playas sin filtros', async () => {
      const playas = [buildEstacionamiento()];
      repo.list.mockResolvedValue(playas);

      const result = await service.list();

      expect(result).toEqual(playas);
      expect(repo.list).toHaveBeenCalledWith({
        estado: undefined,
        search: undefined,
      });
    });

    it('filtra por estado', async () => {
      repo.list.mockResolvedValue([]);

      await service.list('lleno');

      expect(repo.list).toHaveBeenCalledWith({
        estado: 'lleno',
        search: undefined,
      });
    });

    it('filtra por texto de busqueda', async () => {
      repo.list.mockResolvedValue([]);

      await service.list(undefined, 'norte');

      expect(repo.list).toHaveBeenCalledWith({
        estado: undefined,
        search: 'norte',
      });
    });

    it('combina estado y busqueda', async () => {
      repo.list.mockResolvedValue([]);

      await service.list('disponible', 'sur');

      expect(repo.list).toHaveBeenCalledWith({
        estado: 'disponible',
        search: 'sur',
      });
    });
  });

  describe('getById', () => {
    it('devuelve la playa si existe', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());

      const result = await service.getById(buildEstacionamiento().id);

      expect(result).toEqual(buildEstacionamiento());
      expect(repo.findById).toHaveBeenCalledWith(buildEstacionamiento().id);
    });

    it('lanza NotFoundException si no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(service.getById('no-existe')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    const dto = {
      nombre: 'Playa Norte',
      lugar: 'Av. Principal 123',
      capacidad: 120,
    };

    it('crea una playa con valores por defecto para el organizer', async () => {
      repo.create.mockResolvedValue(buildEstacionamiento());

      const result = await service.create(buildUsuario('organizer'), dto);

      expect(result).toEqual(buildEstacionamiento());
      expect(repo.create).toHaveBeenCalledWith({
        nombre: 'Playa Norte',
        lugar: 'Av. Principal 123',
        capacidad: 120,
        ocupados: undefined,
        precio: undefined,
        estado: undefined,
      });
    });

    it('permite a un admin crear con todos los campos', async () => {
      repo.create.mockResolvedValue(buildEstacionamiento());
      const completo = {
        nombre: 'Subsuelo Cubierto',
        lugar: 'Nivel -1',
        capacidad: 80,
        ocupados: 12,
        precio: 3000,
        estado: 'disponible' as const,
      };

      await service.create(buildUsuario('admin'), completo);

      expect(repo.create).toHaveBeenCalledWith(completo);
    });

    it('no permite crear a un staff', async () => {
      await expect(
        service.create(buildUsuario('staff'), dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('no permite crear a un participant', async () => {
      await expect(
        service.create(buildUsuario('participant'), dto),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('rechaza ocupados mayor que la capacidad', async () => {
      await expect(
        service.create(buildUsuario('organizer'), {
          ...dto,
          capacidad: 10,
          ocupados: 11,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('acepta ocupados igual a la capacidad', async () => {
      repo.create.mockResolvedValue(
        buildEstacionamiento({ capacidad: 10, ocupados: 10 }),
      );

      await service.create(buildUsuario('organizer'), {
        ...dto,
        capacidad: 10,
        ocupados: 10,
      });

      expect(repo.create).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('actualiza nombre y precio', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.update.mockResolvedValue(
        buildEstacionamiento({ nombre: 'Playa Este' }),
      );

      const result = await service.update(
        buildUsuario('organizer'),
        buildEstacionamiento().id,
        { nombre: 'Playa Este', precio: 3000 },
      );

      expect(result).toEqual(buildEstacionamiento({ nombre: 'Playa Este' }));
      expect(repo.update).toHaveBeenCalledWith(buildEstacionamiento().id, {
        nombre: 'Playa Este',
        lugar: undefined,
        capacidad: undefined,
        ocupados: undefined,
        precio: 3000,
        estado: undefined,
      });
    });

    it('lanza NotFoundException si la playa no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(
        service.update(buildUsuario('organizer'), 'no-existe', {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('no permite actualizar a un staff', async () => {
      await expect(
        service.update(buildUsuario('staff'), buildEstacionamiento().id, {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.findById).not.toHaveBeenCalled();
    });

    it('no permite actualizar a un participant', async () => {
      await expect(
        service.update(buildUsuario('participant'), buildEstacionamiento().id, {
          nombre: 'Nuevo',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.findById).not.toHaveBeenCalled();
    });

    it('rechaza reducir la capacidad por debajo de ocupados', async () => {
      repo.findById.mockResolvedValue(
        buildEstacionamiento({ capacidad: 120, ocupados: 35 }),
      );

      await expect(
        service.update(buildUsuario('organizer'), buildEstacionamiento().id, {
          capacidad: 10,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('rechaza subir ocupados por encima de la capacidad', async () => {
      repo.findById.mockResolvedValue(
        buildEstacionamiento({ capacidad: 60, ocupados: 60 }),
      );

      await expect(
        service.update(buildUsuario('organizer'), buildEstacionamiento().id, {
          ocupados: 61,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('traduce ESTACIONAMIENTO_NO_ENCONTRADO del repositorio a NotFoundException', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.update.mockRejectedValue(new Error('ESTACIONAMIENTO_NO_ENCONTRADO'));

      await expect(
        service.update(buildUsuario('organizer'), buildEstacionamiento().id, {
          estado: 'cerrado',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('propaga otros errores del repositorio sin convertir', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.update.mockRejectedValue(new Error('FALLA_DE_BASE'));

      await expect(
        service.update(buildUsuario('organizer'), buildEstacionamiento().id, {
          estado: 'cerrado',
        }),
      ).rejects.toThrow('FALLA_DE_BASE');
    });
  });

  describe('remove', () => {
    it('borra una playa existente', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.remove.mockResolvedValue(undefined);

      const result = await service.remove(
        buildUsuario('organizer'),
        buildEstacionamiento().id,
      );

      expect(result).toEqual({ id: buildEstacionamiento().id });
      expect(repo.remove).toHaveBeenCalledWith(buildEstacionamiento().id);
    });

    it('permite borrar a un admin', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.remove.mockResolvedValue(undefined);

      await service.remove(buildUsuario('admin'), buildEstacionamiento().id);

      expect(repo.remove).toHaveBeenCalled();
    });

    it('lanza NotFoundException si la playa no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(
        service.remove(buildUsuario('organizer'), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.remove).not.toHaveBeenCalled();
    });

    it('no permite borrar a un staff', async () => {
      await expect(
        service.remove(buildUsuario('staff'), buildEstacionamiento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.findById).not.toHaveBeenCalled();
    });

    it('no permite borrar a un participant', async () => {
      await expect(
        service.remove(buildUsuario('participant'), buildEstacionamiento().id),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.findById).not.toHaveBeenCalled();
    });

    it('traduce ESTACIONAMIENTO_NO_ENCONTRADO del repositorio a NotFoundException', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.remove.mockRejectedValue(new Error('ESTACIONAMIENTO_NO_ENCONTRADO'));

      await expect(
        service.remove(buildUsuario('organizer'), buildEstacionamiento().id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('propaga otros errores del repositorio sin convertir', async () => {
      repo.findById.mockResolvedValue(buildEstacionamiento());
      repo.remove.mockRejectedValue(new Error('FALLA_DE_BASE'));

      await expect(
        service.remove(buildUsuario('organizer'), buildEstacionamiento().id),
      ).rejects.toThrow('FALLA_DE_BASE');
    });
  });
});
