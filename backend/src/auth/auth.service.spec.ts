// =============================================================================
// ARCHIVO: backend/src/auth/auth.service.spec.ts
// FUNCION: Pruebas unitarias de AuthService (login, registro, refresh, Google y reset).
// =============================================================================
/// <reference types="jest" />
import { TokenRecuperacionEntity } from '../database/entities';
const comoEntidad = <T extends object>(
  clase: new () => T,
  datos: Partial<T>,
): T => Object.assign(new clase(), datos);
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { UsersRepository } from '../users/users.repository';
import { PasswordResetRepository } from './password-reset.repository';
import { Usuario } from '../common/domain.types';

const JWT_SECRET = 'test-secret-time-qr';

function buildUsuario(overrides: Partial<Usuario> = {}): Usuario {
  return Usuario.fromRow({
    id: '11111111-1111-1111-1111-111111111111',
    email: 'ana@example.com',
    password_hash: 'hashed',
    nombre: 'Ana',
    rol: 'participant',
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
    updatePassword: jest.Mock;
  };
  let resetRepository: {
    create: jest.Mock;
    findByToken: jest.Mock;
    markUsed: jest.Mock;
    invalidateForUser: jest.Mock;
  };

  beforeEach(async () => {
    usersRepository = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updatePassword: jest.fn(),
    };
    resetRepository = {
      create: jest.fn(),
      findByToken: jest.fn(),
      markUsed: jest.fn(),
      invalidateForUser: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: PasswordResetRepository, useValue: resetRepository },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn().mockReturnValue(JWT_SECRET),
            get: jest.fn().mockReturnValue('60m'),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('hashPassword / comparePassword', () => {
    it('genera un hash que no coincide con la contrasena en claro', async () => {
      const hash = await service.hashPassword('clave-segura');

      expect(hash).not.toBe('clave-segura');
      expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
    });

    it('produce un hash distinto en cada llamada (sal aleatoria)', async () => {
      expect(await service.hashPassword('clave-segura')).not.toBe(
        await service.hashPassword('clave-segura'),
      );
    });

    it('acepta la contrasena correcta y rechaza la incorrecta', async () => {
      const hash = await service.hashPassword('clave-segura');

      expect(await service.comparePassword('clave-segura', hash)).toBe(true);
      expect(await service.comparePassword('clave-incorrecta', hash)).toBe(
        false,
      );
    });
  });

  describe('signToken / verifyToken', () => {
    it('firma un token con sub, email y rol del usuario', () => {
      const usuario = buildUsuario({ rol: 'organizer' });

      const payload = service.verifyToken(service.signToken(usuario));

      expect(payload.sub).toBe(usuario.id);
      expect(payload.email).toBe(usuario.email);
      expect(payload.rol).toBe('organizer');
      expect(payload.exp).toBeGreaterThan(payload.iat);
    });

    it('no incluye el hash de la contrasena en el token', () => {
      const token = service.signToken(buildUsuario());

      expect(token.split('.')[1]).not.toContain(
        Buffer.from(buildUsuario().password_hash).toString('base64url'),
      );
      expect(jwt.decode(token)).not.toHaveProperty('password_hash');
    });

    it('rechaza un token firmado con otro secreto', () => {
      const token = jwt.sign({ sub: 'x' }, 'otro-secreto');

      expect(() => service.verifyToken(token)).toThrow(jwt.JsonWebTokenError);
    });

    it('rechaza un token expirado', () => {
      const token = jwt.sign({ sub: 'x' }, JWT_SECRET, { expiresIn: '-1s' });

      expect(() => service.verifyToken(token)).toThrow(jwt.TokenExpiredError);
    });
  });

  describe('login', () => {
    it('devuelve token y usuario publico (sin password_hash) con credenciales validas', async () => {
      const usuario = buildUsuario();
      usersRepository.findByEmail.mockResolvedValue({
        ...usuario,
        password_hash: await service.hashPassword('clave-segura'),
      });

      const result = await service.login('ana@example.com', 'clave-segura');

      expect(usersRepository.findByEmail).toHaveBeenCalledWith(
        'ana@example.com',
      );
      expect(result.token).toEqual(expect.any(String));
      expect(result.user).toEqual({
        id: usuario.id,
        email: usuario.email,
        name: usuario.nombre,
        rol: usuario.rol,
      });
      expect(result.user).not.toHaveProperty('password_hash');
    });

    it('lanza UnauthorizedException si el usuario no existe', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.login('desconocido@example.com', 'clave-segura'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('lanza UnauthorizedException si la contrasena no coincide', async () => {
      usersRepository.findByEmail.mockResolvedValue({
        ...buildUsuario(),
        password_hash: await service.hashPassword('otra-clave'),
      });

      await expect(
        service.login('ana@example.com', 'clave-segura'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('no revela si fallo el email o la contrasena (mismo mensaje)', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      const porEmail = await service
        .login('desconocido@example.com', 'clave')
        .catch((e) => e.message);

      usersRepository.findByEmail.mockResolvedValue({
        ...buildUsuario(),
        password_hash: await service.hashPassword('otra-clave'),
      });
      const porPassword = await service
        .login('ana@example.com', 'clave')
        .catch((e) => e.message);

      expect(porEmail).toBe(porPassword);
      expect(porEmail).toBe('Credenciales invalidas');
    });

    it('rechaza a un usuario desactivado aunque la contrasena coincida', async () => {
      usersRepository.findByEmail.mockResolvedValue({
        ...buildUsuario({ activo: false }),
        password_hash: await service.hashPassword('clave-segura'),
      });

      await expect(
        service.login('ana@example.com', 'clave-segura'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('bloquea con 429 tras 5 fallos en un minuto (RNF-03)', async () => {
      usersRepository.findByEmail.mockResolvedValue({
        ...buildUsuario(),
        password_hash: await service.hashPassword('otra-clave'),
      });

      for (let i = 0; i < 5; i++) {
        await expect(
          service.login('ana@example.com', 'clave-erronea', '1.2.3.4'),
        ).rejects.toBeInstanceOf(UnauthorizedException);
      }
      const bloqueado = await service
        .login('ana@example.com', 'clave-erronea', '1.2.3.4')
        .catch((e) => e);
      expect(bloqueado.getStatus()).toBe(429);
      expect(bloqueado.message).toContain('Demasiados intentos');
    });
  });

  describe('register', () => {
    it('crea el usuario con la contrasena hasheada y rol participant', async () => {
      const creado = buildUsuario();
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.create.mockImplementation(
        async (email: string, hash: string, nombre: string, rol: string) => {
          expect(await service.comparePassword('clave-segura', hash)).toBe(
            true,
          );
          return {
            ...creado,
            email,
            password_hash: hash,
            nombre,
            rol,
          } as Usuario;
        },
      );

      const result = await service.register(
        'nuevo@example.com',
        'clave-segura',
        'Nuevo',
      );

      expect(usersRepository.create).toHaveBeenCalledWith(
        'nuevo@example.com',
        expect.any(String),
        'Nuevo',
        'participant',
      );
      expect(result.user.rol).toBe('participant');
      expect(result.token).toEqual(expect.any(String));
    });

    it('usa la parte del email antes de @ como nombre por defecto', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.create.mockResolvedValue(
        buildUsuario({ email: 'sin-nombre@example.com', nombre: 'sin-nombre' }),
      );

      await service.register('sin-nombre@example.com', 'clave-segura', '');

      expect(usersRepository.create).toHaveBeenCalledWith(
        'sin-nombre@example.com',
        expect.any(String),
        'sin-nombre',
        'participant',
      );
    });

    it('lanza ConflictException si el email ya esta registrado', async () => {
      usersRepository.findByEmail.mockResolvedValue(buildUsuario());

      await expect(
        service.register('ana@example.com', 'clave-segura', 'Ana'),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(usersRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('forgotPassword / resetPassword (RF-05)', () => {
    it('responde ok aunque el email no exista (sin enumerar cuentas)', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.forgotPassword('nadie@example.com', '9.9.9.9'),
      ).resolves.toEqual({ ok: true });
      expect(resetRepository.create).not.toHaveBeenCalled();
    });

    it('genera un token para una cuenta existente y activa', async () => {
      usersRepository.findByEmail.mockResolvedValue(buildUsuario());

      await expect(
        service.forgotPassword('ana@example.com', '9.9.9.9'),
      ).resolves.toEqual({ ok: true });
      expect(resetRepository.invalidateForUser).toHaveBeenCalledWith(
        buildUsuario().id,
      );
      expect(resetRepository.create).toHaveBeenCalledWith(
        buildUsuario().id,
        expect.any(String),
        expect.any(Date),
      );
    });

    it('no genera token para una cuenta desactivada, pero responde ok', async () => {
      usersRepository.findByEmail.mockResolvedValue(
        buildUsuario({ activo: false }),
      );

      await expect(
        service.forgotPassword('ana@example.com', '9.9.9.9'),
      ).resolves.toEqual({ ok: true });
      expect(resetRepository.create).not.toHaveBeenCalled();
    });

    it('resetea la contrasena con un token valido y lo marca usado', async () => {
      const usuario = buildUsuario();
      resetRepository.findByToken.mockResolvedValue(
        comoEntidad(TokenRecuperacionEntity, {
          id: 'token-id',
          usuario_id: usuario.id,
          token: 'token-valido',
          usado: false,
          expires_at: new Date(Date.now() + 10 * 60 * 1000),
          created_at: new Date(),
        }),
      );
      usersRepository.findById.mockResolvedValue(usuario);

      await expect(
        service.resetPassword('token-valido', 'nueva-clave-123', '9.9.9.9'),
      ).resolves.toEqual({ ok: true });
      expect(usersRepository.updatePassword).toHaveBeenCalledWith(
        usuario.id,
        expect.any(String),
      );
      expect(resetRepository.markUsed).toHaveBeenCalledWith('token-valido');
    });

    it('rechaza un token ya usado, vencido o inexistente', async () => {
      resetRepository.findByToken.mockResolvedValue(null);
      await expect(
        service.resetPassword('inexistente', 'nueva-clave-123', '9.9.9.9'),
      ).rejects.toBeInstanceOf(BadRequestException);

      resetRepository.findByToken.mockResolvedValue(
        comoEntidad(TokenRecuperacionEntity, {
          usuario_id: 'x',
          usado: true,
          expires_at: new Date(Date.now() + 10 * 60 * 1000),
        }),
      );
      await expect(
        service.resetPassword('usado', 'nueva-clave-123', '9.9.9.8'),
      ).rejects.toBeInstanceOf(BadRequestException);

      resetRepository.findByToken.mockResolvedValue(
        comoEntidad(TokenRecuperacionEntity, {
          usuario_id: 'x',
          usado: false,
          expires_at: new Date(Date.now() - 1000),
        }),
      );
      await expect(
        service.resetPassword('vencido', 'nueva-clave-123', '9.9.9.7'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(usersRepository.updatePassword).not.toHaveBeenCalled();
    });
  });

  describe('loginOrCreateGoogleUser', () => {
    it('inicia sesion para un usuario existente y activo', async () => {
      const usuario = buildUsuario({ email: 'google@example.com' });
      usersRepository.findByEmail.mockResolvedValue(usuario);

      const result = await service.loginOrCreateGoogleUser({
        email: 'Google@Example.com',
        name: 'Google User',
      });

      expect(result.token).toEqual(expect.any(String));
      expect(result.user.email).toBe('google@example.com');
      expect(usersRepository.create).not.toHaveBeenCalled();
    });

    it('crea un usuario participant si no existe previamente', async () => {
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.create.mockImplementation(
        async (
          email: string,
          passwordHash: string,
          nombre: string,
          rol: string,
        ) =>
          buildUsuario({
            email,
            password_hash: passwordHash,
            nombre,
            rol: rol as Usuario['rol'],
          }),
      );

      const result = await service.loginOrCreateGoogleUser({
        email: 'nuevo.google@example.com',
        name: 'Nuevo Google',
      });

      expect(usersRepository.create).toHaveBeenCalledWith(
        'nuevo.google@example.com',
        expect.any(String),
        'Nuevo Google',
        'participant',
      );
      expect(result.user.email).toBe('nuevo.google@example.com');
      expect(result.user.name).toBe('Nuevo Google');
      expect(result.user.rol).toBe('participant');
    });

    it('rechaza iniciar sesion con Google si la cuenta esta desactivada', async () => {
      usersRepository.findByEmail.mockResolvedValue(
        buildUsuario({ email: 'inactivo@example.com', activo: false }),
      );

      await expect(
        service.loginOrCreateGoogleUser({
          email: 'inactivo@example.com',
          name: 'Inactivo',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
