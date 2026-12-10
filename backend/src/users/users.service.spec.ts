// =============================================================================
// ARCHIVO: backend/src/users/users.service.spec.ts
// FUNCION: Pruebas unitarias de UsersService (listado seguro y cambio de rol).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';
import { Usuario } from '../common/domain.types';

const ADMIN_ID = 'aaaaaaaa-0000-0000-0000-00000000000a';
const USUARIO_ID = 'u1111111-0000-0000-0000-000000000001';

function buildUsuario(overrides: Partial<Usuario> = {}): Usuario {
  return Usuario.fromRow({
    id: USUARIO_ID,
    email: 'ana@example.com',
    password_hash: 'hash-secreto',
    nombre: 'Ana',
    rol: 'participant',
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

describe('UsersService', () => {
  let service: UsersService;
  let repo: { list: jest.Mock; updateRol: jest.Mock };

  beforeEach(async () => {
    repo = { list: jest.fn(), updateRol: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: UsersRepository, useValue: repo }],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  describe('list', () => {
    it('devuelve los usuarios sin exponer el hash de contrasena', async () => {
      repo.list.mockResolvedValue([buildUsuario()]);

      const usuarios = await service.list();

      expect(usuarios).toEqual([
        {
          id: USUARIO_ID,
          email: 'ana@example.com',
          name: 'Ana',
          rol: 'participant',
        },
      ]);
      expect(usuarios[0]).not.toHaveProperty('password_hash');
    });
  });

  describe('updateRol', () => {
    it('cambia el rol y devuelve el usuario publico', async () => {
      repo.updateRol.mockResolvedValue(buildUsuario({ rol: 'staff' }));
      const admin = buildUsuario({ id: ADMIN_ID, rol: 'admin' });

      const usuario = await service.updateRol(USUARIO_ID, 'staff', admin);

      expect(repo.updateRol).toHaveBeenCalledWith(USUARIO_ID, 'staff');
      expect(usuario).toEqual({
        id: USUARIO_ID,
        email: 'ana@example.com',
        name: 'Ana',
        rol: 'staff',
      });
    });

    it('lanza NotFoundException si el usuario no existe', async () => {
      repo.updateRol.mockResolvedValue(null);
      const admin = buildUsuario({ id: ADMIN_ID, rol: 'admin' });

      await expect(
        service.updateRol('no-existe', 'staff', admin),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('bloquea que un admin se quite su propio rol (RF-08)', async () => {
      const admin = buildUsuario({ id: ADMIN_ID, rol: 'admin' });

      await expect(
        service.updateRol(ADMIN_ID, 'participant', admin),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.updateRol).not.toHaveBeenCalled();
    });
  });
});
