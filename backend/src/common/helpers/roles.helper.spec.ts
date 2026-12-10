// =============================================================================
// ARCHIVO: backend/src/common/helpers/roles.helper.spec.ts
// FUNCION: Pruebas unitarias de roles.helper y serializacion de usuario publico.
// =============================================================================
/// <reference types="jest" />
import { canManageEvent, hasRole, isAdmin, isOrganizer } from './roles.helper';
import { toPublicUser } from './user.helper';
import { Usuario } from '../domain.types';

const ORGANIZER_ID = 'bbbbbbbb-0000-0000-0000-00000000000b';

function buildUsuario(rol: Usuario['rol'], id = ORGANIZER_ID): Usuario {
  return Usuario.fromRow({
    id,
    email: 'usuario@example.com',
    password_hash: 'hash',
    nombre: 'Usuario',
    rol,
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  });
}

describe('roles.helper', () => {
  describe('isAdmin / isOrganizer', () => {
    it('identifica admin y organizer por rol', () => {
      expect(isAdmin(buildUsuario('admin'))).toBe(true);
      expect(isAdmin(buildUsuario('organizer'))).toBe(false);
      expect(isOrganizer(buildUsuario('organizer'))).toBe(true);
      expect(isOrganizer(buildUsuario('staff'))).toBe(false);
    });
  });

  describe('canManageEvent', () => {
    it('el admin administra cualquier evento', () => {
      expect(canManageEvent(buildUsuario('admin'), 'otro-id')).toBe(true);
    });

    it('el organizer administra solo sus propios eventos', () => {
      expect(canManageEvent(buildUsuario('organizer'), ORGANIZER_ID)).toBe(
        true,
      );
      expect(canManageEvent(buildUsuario('organizer'), 'otro-id')).toBe(false);
    });

    it('staff y participant no administran eventos', () => {
      expect(canManageEvent(buildUsuario('staff'), ORGANIZER_ID)).toBe(false);
      expect(canManageEvent(buildUsuario('participant'), ORGANIZER_ID)).toBe(
        false,
      );
    });
  });

  describe('hasRole', () => {
    it('devuelve true si el rol esta entre los permitidos', () => {
      expect(hasRole(buildUsuario('staff'), 'admin', 'staff')).toBe(true);
    });

    it('devuelve false si el rol no esta entre los permitidos', () => {
      expect(hasRole(buildUsuario('participant'), 'admin', 'staff')).toBe(
        false,
      );
    });

    it('devuelve false si no se pasa ningun rol', () => {
      expect(hasRole(buildUsuario('admin'))).toBe(false);
    });
  });
});

describe('user.helper', () => {
  describe('toPublicUser', () => {
    it('proyecta el usuario sin datos sensibles', () => {
      expect(toPublicUser(buildUsuario('participant'))).toEqual({
        id: ORGANIZER_ID,
        email: 'usuario@example.com',
        name: 'Usuario',
        rol: 'participant',
      });
    });

    it('no incluye password_hash ni activo', () => {
      const publico = toPublicUser(buildUsuario('participant'));

      expect(Object.keys(publico).sort()).toEqual([
        'email',
        'id',
        'name',
        'rol',
      ]);
    });
  });
});
