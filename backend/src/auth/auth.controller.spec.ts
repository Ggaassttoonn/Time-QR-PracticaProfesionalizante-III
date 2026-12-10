// =============================================================================
// ARCHIVO: backend/src/auth/auth.controller.spec.ts
// FUNCION: Pruebas unitarias de AuthController.
// Verifica que los tokens JWT se envien en cookies httpOnly sin exponerse en JSON.
// =============================================================================
/// <reference types="jest" />
import { Test } from '@nestjs/testing';
import { Response, Request } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController (cookies httpOnly sin duplicacion de tokens)', () => {
  let controller: AuthController;
  let authService: {
    login: jest.Mock;
    register: jest.Mock;
    refresh: jest.Mock;
    loginWithGoogleToken: jest.Mock;
    loginWithGoogleCode: jest.Mock;
    buildGoogleAuthUrl: jest.Mock;
  };
  let mockRes: {
    cookie: jest.Mock;
    status: jest.Mock;
    redirect: jest.Mock;
    clearCookie: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      login: jest.fn(),
      register: jest.fn(),
      refresh: jest.fn(),
      loginWithGoogleToken: jest.fn(),
      loginWithGoogleCode: jest.fn(),
      buildGoogleAuthUrl: jest.fn(),
    };
    mockRes = {
      cookie: jest.fn(),
      status: jest.fn(),
      redirect: jest.fn(),
      clearCookie: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = moduleRef.get(AuthController);
  });

  it('login envia tokens solo por cookies httpOnly y no en el body JSON', async () => {
    const user = {
      id: 'u1',
      email: 'a@b.com',
      name: 'Ana',
      rol: 'participant',
    };
    authService.login.mockResolvedValue({
      token: 'jwt-secret',
      refreshToken: 'ref-secret',
      user,
    });

    const body = await controller.login(
      { email: 'a@b.com', password: '123' },
      mockRes as unknown as Response,
      '127.0.0.1',
    );

    expect(mockRes.cookie).toHaveBeenCalledWith(
      'token',
      'jwt-secret',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(mockRes.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'ref-secret',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(body).toEqual({ user });
    expect(body).not.toHaveProperty('token');
    expect(body).not.toHaveProperty('refreshToken');
  });

  it('googleCallback redirige a /dashboard sin exponer tokens en la URL', async () => {
    authService.loginWithGoogleCode.mockResolvedValue({
      token: 'jwt-google',
      refreshToken: 'ref-google',
      user: { id: 'u1' },
    });

    const mockReq = {
      headers: { host: 'localhost:3000' },
      protocol: 'http',
      get: (name: string) =>
        name.toLowerCase() === 'host' ? 'localhost:3000' : undefined,
    } as unknown as Request;

    await controller.googleCallback(
      'auth-code',
      undefined,
      mockReq,
      mockRes as unknown as Response,
    );

    expect(mockRes.cookie).toHaveBeenCalledWith(
      'token',
      'jwt-google',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(mockRes.redirect).toHaveBeenCalledWith(
      'http://localhost:3000/dashboard',
    );
    const redirectTarget = mockRes.redirect.mock.calls[0][0] as string;
    expect(redirectTarget).not.toContain('google_token');
    expect(redirectTarget).not.toContain('google_refresh_token');
  });

  it('googleRedirect avisa en la app si el origen publico no es HTTPS fuera de localhost', () => {
    const envOriginal = process.env.PUBLIC_BASE_URL;
    process.env.PUBLIC_BASE_URL = 'http://149.34.224.89:8087';
    try {
      const mockReq = {
        protocol: 'http',
        get: (name: string) =>
          name.toLowerCase() === 'host' ? '149.34.224.89:8087' : undefined,
      } as unknown as Request;

      controller.googleRedirect(mockReq, mockRes as unknown as Response);

      expect(mockRes.redirect).toHaveBeenCalledWith(
        expect.stringContaining('http://149.34.224.89:8087/?google_error='),
      );
      const target = mockRes.redirect.mock.calls[0][0] as string;
      expect(decodeURIComponent(target)).toContain('requiere HTTPS');
      expect(authService.buildGoogleAuthUrl).not.toHaveBeenCalled();
    } finally {
      process.env.PUBLIC_BASE_URL = envOriginal;
    }
  });
});
