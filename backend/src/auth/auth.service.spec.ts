/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { AuthService } from './auth.service';
import { UsersRepository } from '../users/users.repository';
import { Usuario } from '../common/domain.types';

const JWT_SECRET = 'test-secret-time-qr';

function buildUsuario(overrides: Partial<Usuario> = {}): Usuario {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'ana@example.com',
    password_hash: 'hashed',
    nombre: 'Ana',
    rol: 'participant',
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let usersRepository: { findByEmail: jest.Mock; create: jest.Mock };

  beforeEach(async () => {
    usersRepository = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: usersRepository },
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
    it('genera un hash que no coincide con la contrasena en claro', () => {
      const hash = service.hashPassword('clave-segura');

      expect(hash).not.toBe('clave-segura');
      expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
    });

    it('produce un hash distinto en cada llamada (sal aleatoria)', () => {
      expect(service.hashPassword('clave-segura')).not.toBe(
        service.hashPassword('clave-segura'),
      );
    });

    it('acepta la contrasena correcta y rechaza la incorrecta', () => {
      const hash = service.hashPassword('clave-segura');

      expect(service.comparePassword('clave-segura', hash)).toBe(true);
      expect(service.comparePassword('clave-incorrecta', hash)).toBe(false);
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
        password_hash: service.hashPassword('clave-segura'),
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
        password_hash: service.hashPassword('otra-clave'),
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
        password_hash: service.hashPassword('otra-clave'),
      });
      const porPassword = await service
        .login('ana@example.com', 'clave')
        .catch((e) => e.message);

      expect(porEmail).toBe(porPassword);
      expect(porEmail).toBe('Credenciales invalidas');
    });
  });

  describe('register', () => {
    it('crea el usuario con la contrasena hasheada y rol participant', async () => {
      const creado = buildUsuario();
      usersRepository.findByEmail.mockResolvedValue(null);
      usersRepository.create.mockImplementation(
        async (email: string, hash: string, nombre: string, rol: string) => {
          expect(service.comparePassword('clave-segura', hash)).toBe(true);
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
});
