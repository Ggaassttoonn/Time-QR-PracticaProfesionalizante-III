// =============================================================================
// ARCHIVO: backend/src/eventos/eventos.service.spec.ts
// FUNCION: Pruebas unitarias de EventosService (estados, visibilidad y propiedad).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { EventosService } from './eventos.service';
import { EventosRepository } from './eventos.repository';
import { Evento, Usuario } from '../common/domain.types';

const ADMIN_ID = 'aaaaaaaa-0000-0000-0000-00000000000a';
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
    descripcion: 'Descripcion',
    lugar: 'Aula 1',
    fecha_hora: new Date('2030-06-01T18:00:00Z'),
    aforo: 10,
    imagen_url: null,
    ticket_imagen_url: null,
    precio: 0,
    estado: 'borrador',
    tiene_catering: false,
    tiene_estacionamiento: false,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

const CREATE_VALIDO = {
  nombre: 'Concierto',
  lugar: 'Parque central',
  fecha_hora: '2030-06-01T18:00:00Z',
  aforo: 50,
};

describe('EventosService', () => {
  let service: EventosService;
  let repo: {
    list: jest.Mock;
    create: jest.Mock;
    findById: jest.Mock;
    update: jest.Mock;
    updateEstado: jest.Mock;
    remove: jest.Mock;
    countEntradas: jest.Mock;
  };

  beforeEach(async () => {
    repo = {
      list: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      updateEstado: jest.fn(),
      remove: jest.fn(),
      countEntradas: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        EventosService,
        { provide: EventosRepository, useValue: repo },
      ],
    }).compile();

    service = moduleRef.get(EventosService);
  });

  describe('list', () => {
    it('pasa rol, organizador y estado al repositorio', async () => {
      repo.list.mockResolvedValue([]);

      await service.list(buildUsuario('admin', ADMIN_ID), 'publicado');

      expect(repo.list).toHaveBeenCalledWith({
        rol: 'admin',
        organizador_id: ADMIN_ID,
        estado: 'publicado',
      });
    });

    it('omite el filtro de estado cuando no se indica', async () => {
      repo.list.mockResolvedValue([]);

      await service.list(buildUsuario('participant'), undefined);

      expect(repo.list).toHaveBeenCalledWith({
        rol: 'participant',
        organizador_id: ORGANIZER_ID,
        estado: undefined,
      });
    });
  });

  describe('create', () => {
    it('crea el evento con el organizador autenticado y fecha como Date', async () => {
      repo.create.mockResolvedValue(buildEvento());
      const organizer = buildUsuario('organizer');

      const evento = await service.create(organizer, {
        ...CREATE_VALIDO,
        descripcion: 'Concierto de prueba',
        imagen_url: '/api/uploads/foto.png',
      });

      expect(repo.create).toHaveBeenCalledWith({
        organizador_id: ORGANIZER_ID,
        nombre: 'Concierto',
        descripcion: 'Concierto de prueba',
        lugar: 'Parque central',
        direccion: null,
        fecha_hora: new Date('2030-06-01T18:00:00Z'),
        entradas_disponibles: 50,
        imagen_url: '/api/uploads/foto.png',
        precio: 0,
        tiene_catering: undefined,
        tiene_estacionamiento: undefined,
      });
      expect(evento).toEqual(buildEvento());
    });

    it('normaliza descripcion e imagen_url opcionales a null', async () => {
      repo.create.mockResolvedValue(buildEvento());

      await service.create(buildUsuario('organizer'), { ...CREATE_VALIDO });

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({ descripcion: null, imagen_url: null }),
      );
    });

    it('rechaza una fecha y hora en el pasado', async () => {
      await expect(
        service.create(buildUsuario('organizer'), {
          ...CREATE_VALIDO,
          fecha_hora: '2020-01-01T10:00:00Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('rechaza una fecha y hora exactamente igual al instante actual', async () => {
      await expect(
        service.create(buildUsuario('organizer'), {
          ...CREATE_VALIDO,
          fecha_hora: new Date(Date.now() - 1000).toISOString(),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('permite al admin habilitar catering y estacionamiento al crear', async () => {
      repo.create.mockResolvedValue(buildEvento());

      await service.create(buildUsuario('admin', ADMIN_ID), {
        ...CREATE_VALIDO,
        tiene_catering: true,
        tiene_estacionamiento: true,
      });

      expect(repo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          tiene_catering: true,
          tiene_estacionamiento: true,
        }),
      );
    });

    it('permite al organizer habilitar catering y estacionamiento al crear', async () => {
      repo.create.mockResolvedValue(buildEvento());

      await service.create(buildUsuario('organizer'), {
        ...CREATE_VALIDO,
        tiene_catering: true,
        tiene_estacionamiento: true,
      });

      const llamado = repo.create.mock.calls[0][0];
      expect(llamado.tiene_catering).toBe(true);
      expect(llamado.tiene_estacionamiento).toBe(true);
    });
  });

  describe('getById', () => {
    it('devuelve un evento publicado a cualquier usuario autenticado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'publicado' }));

      const evento = await service.getById(buildUsuario('participant'), 'e1');

      expect(evento.nombre).toBe('Evento de prueba');
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(
        service.getById(buildUsuario('admin'), 'no-existe'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('permite ver un borrador a su organizador', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.getById(buildUsuario('organizer'), 'e1'),
      ).resolves.toBeDefined();
    });

    it('permite ver un borrador al admin', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.getById(buildUsuario('admin', ADMIN_ID), 'e1'),
      ).resolves.toBeDefined();
    });

    it('niega ver un borrador a un participant', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.getById(buildUsuario('participant'), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('niega ver un borrador a un organizador ajeno', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.getById(buildUsuario('organizer', OTRO_ORGANIZER_ID), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('niega ver un evento cancelado a un participant', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'cancelado' }));

      await expect(
        service.getById(buildUsuario('participant'), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('update', () => {
    it('actualiza solo los campos presentes en el body', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(buildEvento({ nombre: 'Nuevo nombre' }));

      await service.update(buildUsuario('admin', ADMIN_ID), 'e1', {
        nombre: 'Nuevo nombre',
      });

      expect(repo.update).toHaveBeenCalledWith('e1', {
        nombre: 'Nuevo nombre',
      });
    });

    it('permite vaciar la descripcion con string vacio', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(buildEvento({ descripcion: '' }));

      await service.update(buildUsuario('admin', ADMIN_ID), 'e1', {
        descripcion: '',
      });

      expect(repo.update).toHaveBeenCalledWith('e1', { descripcion: '' });
    });

    it('convierte fecha_hora a Date', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(buildEvento());

      await service.update(buildUsuario('admin', ADMIN_ID), 'e1', {
        fecha_hora: '2031-01-02T20:00:00Z',
      });

      expect(repo.update).toHaveBeenCalledWith('e1', {
        fecha_hora: new Date('2031-01-02T20:00:00Z'),
      });
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(
        service.update(buildUsuario('admin', ADMIN_ID), 'no-existe', {}),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza ForbiddenException si el usuario no administra el evento', async () => {
      repo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.update(buildUsuario('organizer'), 'e1', { nombre: 'X' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('permite al admin habilitar catering y estacionamiento', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(
        buildEvento({ tiene_catering: true, tiene_estacionamiento: true }),
      );

      await service.update(buildUsuario('admin', ADMIN_ID), 'e1', {
        tiene_catering: true,
        tiene_estacionamiento: true,
      });

      expect(repo.update).toHaveBeenCalledWith('e1', {
        tiene_catering: true,
        tiene_estacionamiento: true,
      });
    });

    it('permite al organizer habilitar catering y estacionamiento', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(buildEvento());

      await service.update(buildUsuario('organizer'), 'e1', {
        nombre: 'Nuevo nombre',
        tiene_catering: true,
        tiene_estacionamiento: true,
      });

      expect(repo.update).toHaveBeenCalledWith('e1', {
        nombre: 'Nuevo nombre',
        tiene_catering: true,
        tiene_estacionamiento: true,
      });
    });
  });

  describe('publicar', () => {
    it('cambia el estado de borrador a publicado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));
      repo.updateEstado.mockResolvedValue(buildEvento({ estado: 'publicado' }));

      const evento = await service.publicar(buildUsuario('organizer'), 'e1');

      expect(repo.updateEstado).toHaveBeenCalledWith('e1', 'publicado');
      expect(evento?.estado).toBe('publicado');
    });

    it('no deja publicar un evento ya publicado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'publicado' }));

      await expect(
        service.publicar(buildUsuario('organizer'), 'e1'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.updateEstado).not.toHaveBeenCalled();
    });

    it('no deja publicar un evento cancelado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'cancelado' }));

      await expect(
        service.publicar(buildUsuario('organizer'), 'e1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('no deja publicar por un participant', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.publicar(buildUsuario('participant'), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('cancelar', () => {
    it('cambia el estado de publicado a cancelado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'publicado' }));
      repo.updateEstado.mockResolvedValue(buildEvento({ estado: 'cancelado' }));

      const evento = await service.cancelar(buildUsuario('organizer'), 'e1');

      expect(repo.updateEstado).toHaveBeenCalledWith('e1', 'cancelado');
      expect(evento?.estado).toBe('cancelado');
    });

    it('no deja cancelar un evento en borrador', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'borrador' }));

      await expect(
        service.cancelar(buildUsuario('organizer'), 'e1'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.updateEstado).not.toHaveBeenCalled();
    });

    it('no deja cancelar un evento ya cancelado', async () => {
      repo.findById.mockResolvedValue(buildEvento({ estado: 'cancelado' }));

      await expect(
        service.cancelar(buildUsuario('organizer'), 'e1'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('updateImagen', () => {
    it('guarda la URL de la imagen subida', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.update.mockResolvedValue(
        buildEvento({ imagen_url: '/api/uploads/foto.png' }),
      );

      await service.updateImagen(
        buildUsuario('admin', ADMIN_ID),
        'e1',
        '/api/uploads/foto.png',
      );

      expect(repo.update).toHaveBeenCalledWith('e1', {
        imagen_url: '/api/uploads/foto.png',
      });
    });

    it('lanza NotFoundException si el evento no existe', async () => {
      repo.findById.mockResolvedValue(null);

      await expect(
        service.updateImagen(
          buildUsuario('admin', ADMIN_ID),
          'no-existe',
          '/api/uploads/foto.png',
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('remove', () => {
    it('borra el evento cuando no tiene entradas emitidas', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.countEntradas.mockResolvedValue(0);
      repo.remove.mockResolvedValue(buildEvento());

      await service.remove(buildUsuario('admin', ADMIN_ID), 'e1');

      expect(repo.remove).toHaveBeenCalledWith('e1');
    });

    it('no borra un evento con entradas emitidas', async () => {
      repo.findById.mockResolvedValue(buildEvento());
      repo.countEntradas.mockResolvedValue(3);

      await expect(
        service.remove(buildUsuario('admin', ADMIN_ID), 'e1'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.remove).not.toHaveBeenCalled();
    });

    it('lanza ForbiddenException si el usuario no administra el evento', async () => {
      repo.findById.mockResolvedValue(
        buildEvento({ organizador_id: OTRO_ORGANIZER_ID }),
      );

      await expect(
        service.remove(buildUsuario('organizer'), 'e1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.countEntradas).not.toHaveBeenCalled();
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });
});
