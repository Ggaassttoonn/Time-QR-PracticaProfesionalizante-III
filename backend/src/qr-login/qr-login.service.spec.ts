// =============================================================================
// ARCHIVO: backend/src/qr-login/qr-login.service.spec.ts
// FUNCION: Pruebas unitarias de QrLoginService (creacion, polling y aprobacion).
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { QrLoginService } from './qr-login.service';
import { QrLoginRepository } from './qr-login.repository';
import { UsersRepository } from '../users/users.repository';
import { AuthService } from '../auth/auth.service';
import { Usuario } from '../common/domain.types';

const SESSION_ID = 's1111111-0000-0000-0000-000000000001';
const SESSION_TOKEN = 'token-sesion';
const USUARIO_ID = 'u1111111-0000-0000-0000-000000000001';

function buildUsuario(): Usuario {
  return Usuario.fromRow({
    id: USUARIO_ID,
    email: 'ana@example.com',
    password_hash: 'hash',
    nombre: 'Ana',
    rol: 'participant',
    activo: true,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
  });
}

function buildSesion(overrides: Record<string, unknown> = {}) {
  return {
    id: SESSION_ID,
    token: SESSION_TOKEN,
    usuario_id: null,
    status: 'pending',
    created_at: new Date('2026-01-01T00:00:00Z'),
    expires_at: new Date('2030-01-01T00:00:02Z'),
    ...overrides,
  };
}

describe('QrLoginService', () => {
  let service: QrLoginService;
  let qrRepo: {
    create: jest.Mock;
    findById: jest.Mock;
    approve: jest.Mock;
    consumeApproved: jest.Mock;
  };
  let usersRepo: { findById: jest.Mock };
  let authService: { verifyToken: jest.Mock; signToken: jest.Mock };

  beforeEach(async () => {
    qrRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      approve: jest.fn(),
      consumeApproved: jest.fn(),
    };
    usersRepo = { findById: jest.fn() };
    authService = { verifyToken: jest.fn(), signToken: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        QrLoginService,
        { provide: QrLoginRepository, useValue: qrRepo },
        { provide: UsersRepository, useValue: usersRepo },
        { provide: AuthService, useValue: authService },
      ],
    }).compile();

    service = moduleRef.get(QrLoginService);
  });

  describe('create', () => {
    it('devuelve la sesion pendiente con expiresAt en ISO y approveUrl armado', async () => {
      qrRepo.create.mockResolvedValue(buildSesion());

      const result = await service.create('http://localhost:3000');

      expect(result.id).toBe(SESSION_ID);
      expect(result.status).toBe('pending');
      expect(result.expiresAt).toBe('2030-01-01T00:00:02.000Z');
      expect(result.approveUrl).toBe(
        `http://localhost:3000/api/qr-login/${SESSION_ID}/approve#token=${SESSION_TOKEN}`,
      );
    });

    it('no expone el token de la sesion en la respuesta', async () => {
      qrRepo.create.mockResolvedValue(buildSesion());

      const result = await service.create('http://localhost:3000');

      expect(result).not.toHaveProperty('token');
    });
  });

  describe('getStatus', () => {
    it('devuelve user null mientras la sesion esta pendiente', async () => {
      qrRepo.findById.mockResolvedValue(buildSesion());

      const result = await service.getStatus(SESSION_ID, SESSION_TOKEN);

      expect(result.status).toBe('pending');
      expect(result.user).toBeNull();
      expect(usersRepo.findById).not.toHaveBeenCalled();
    });

    it('devuelve el usuario y un JWT cuando la sesion fue aprobada', async () => {
      const aprobada = buildSesion({
        status: 'approved',
        usuario_id: USUARIO_ID,
      });
      qrRepo.findById.mockResolvedValue(aprobada);
      qrRepo.consumeApproved.mockResolvedValue(aprobada);
      usersRepo.findById.mockResolvedValue(buildUsuario());
      authService.signToken.mockReturnValue('jwt-de-prueba');

      const result = await service.getStatus(SESSION_ID, SESSION_TOKEN);

      expect(qrRepo.consumeApproved).toHaveBeenCalledWith(
        SESSION_ID,
        SESSION_TOKEN,
      );
      expect(result.user).toEqual({
        id: USUARIO_ID,
        email: 'ana@example.com',
        name: 'Ana',
        rol: 'participant',
      });
      expect(result.user).not.toHaveProperty('password_hash');
      expect(result.token).toBe('jwt-de-prueba');
    });

    it('entrega el JWT una sola vez: la segunda poll queda sin token', async () => {
      const aprobada = buildSesion({
        status: 'approved',
        usuario_id: USUARIO_ID,
      });
      qrRepo.findById.mockResolvedValue(aprobada);
      qrRepo.consumeApproved
        .mockResolvedValueOnce(aprobada)
        .mockResolvedValueOnce(null);
      usersRepo.findById.mockResolvedValue(buildUsuario());
      authService.signToken.mockReturnValue('jwt-de-prueba');

      const primera = await service.getStatus(SESSION_ID, SESSION_TOKEN);
      const segunda = await service.getStatus(SESSION_ID, SESSION_TOKEN);

      expect(primera.token).toBe('jwt-de-prueba');
      expect(segunda.token).toBeNull();
      expect(segunda.user).toBeNull();
      expect(segunda.status).toBe('expired');
      expect(usersRepo.findById).toHaveBeenCalledTimes(1);
    });

    it('no devuelve JWT mientras la sesion esta pendiente', async () => {
      qrRepo.findById.mockResolvedValue(buildSesion());

      const result = await service.getStatus(SESSION_ID, SESSION_TOKEN);

      expect(result.token).toBeNull();
    });

    it('lanza NotFoundException si la sesion no existe', async () => {
      qrRepo.findById.mockResolvedValue(null);

      await expect(
        service.getStatus('no-existe', SESSION_TOKEN),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('lanza NotFoundException si falta el token del QR', async () => {
      qrRepo.findById.mockResolvedValue(buildSesion());

      await expect(service.getStatus(SESSION_ID, '')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('lanza NotFoundException si el token del QR no coincide', async () => {
      qrRepo.findById.mockResolvedValue(buildSesion());

      await expect(
        service.getStatus(SESSION_ID, 'otro-token'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('approve', () => {
    it('exige autenticacion movil (Bearer o cookie) antes de aprobar', async () => {
      await expect(
        service.approve(SESSION_ID, SESSION_TOKEN, ''),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(qrRepo.approve).not.toHaveBeenCalled();
    });

    it('rechaza un token de autenticacion invalido', async () => {
      authService.verifyToken.mockImplementation(() => {
        throw new Error('invalid signature');
      });

      await expect(
        service.approve(SESSION_ID, SESSION_TOKEN, 'token-roto'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(qrRepo.approve).not.toHaveBeenCalled();
    });

    it('lanza NotFoundException si el usuario del token no existe', async () => {
      authService.verifyToken.mockReturnValue({ sub: USUARIO_ID });
      usersRepo.findById.mockResolvedValue(null);

      await expect(
        service.approve(SESSION_ID, SESSION_TOKEN, 'token-valido'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(qrRepo.approve).not.toHaveBeenCalled();
    });

    it('delega la aprobacion al repositorio con el usuario del token', async () => {
      const sesion = buildSesion({
        status: 'approved',
        usuario_id: USUARIO_ID,
      });
      authService.verifyToken.mockReturnValue({ sub: USUARIO_ID });
      usersRepo.findById.mockResolvedValue(buildUsuario());
      qrRepo.approve.mockResolvedValue(sesion);

      const result = await service.approve(
        SESSION_ID,
        SESSION_TOKEN,
        'token-valido',
      );

      expect(qrRepo.approve).toHaveBeenCalledWith(
        SESSION_ID,
        SESSION_TOKEN,
        USUARIO_ID,
      );
      expect(result?.status).toBe('approved');
    });

    it('devuelve null cuando la sesion no coincide o ya expiro', async () => {
      authService.verifyToken.mockReturnValue({ sub: USUARIO_ID });
      usersRepo.findById.mockResolvedValue(buildUsuario());
      qrRepo.approve.mockResolvedValue(null);

      await expect(
        service.approve(SESSION_ID, 'token-que-no-corresponde', 'token-valido'),
      ).resolves.toBeNull();
    });
  });
});
