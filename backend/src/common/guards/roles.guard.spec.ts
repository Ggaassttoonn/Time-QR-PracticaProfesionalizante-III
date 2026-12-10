// =============================================================================
// ARCHIVO: backend/src/common/guards/roles.guard.spec.ts
// FUNCION: Pruebas unitarias de RolesGuard (validacion de roles por ruta/clase).
// =============================================================================
/// <reference types="jest" />
import { ForbiddenException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';
import { Usuario } from '../domain.types';

const handlerFn = () => undefined;

function buildContext(user?: Partial<Usuario>): ExecutionContext {
  const request = { user };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => handlerFn,
    getClass: () => RolesGuard,
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: { getAllAndOverride: jest.Mock };

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('permite el acceso si el endpoint no declara roles', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(buildContext({ rol: 'participant' }))).toBe(true);
  });

  it('permite el acceso si el usuario tiene uno de los roles exigidos', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'organizer']);

    expect(guard.canActivate(buildContext({ rol: 'organizer' }))).toBe(true);
  });

  it('lanza ForbiddenException si el rol del usuario no esta permitido', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(() =>
      guard.canActivate(buildContext({ rol: 'participant' })),
    ).toThrow(ForbiddenException);
  });

  it('lanza ForbiddenException si no hay usuario en la request', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(() => guard.canActivate(buildContext())).toThrow(ForbiddenException);
  });

  it('consulta la metadata con el orden handler y clase', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    guard.canActivate(buildContext({ rol: 'participant' }));

    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, [
      handlerFn,
      RolesGuard,
    ]);
  });
});
