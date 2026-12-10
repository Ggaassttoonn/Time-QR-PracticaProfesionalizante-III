// =============================================================================
// ARCHIVO: backend/src/database/entities/entities.spec.ts
// FUNCION: Pruebas unitarias del comportamiento POO y metodos de dominio de las
// entidades TypeORM (Usuario, Evento, Entrada, Estacionamiento, Pago y tokens).
// =============================================================================
/// <reference types="jest" />
import { RefreshTokenEntity } from './refresh-token.entity';
import { TokenRecuperacionEntity } from './tokens-recuperacion.entity';
import {
  Entrada,
  Estacionamiento,
  Evento,
  Pago,
  Usuario,
} from '../../common/domain.types';

describe('Entidades de dominio (POO y relaciones)', () => {
  it('Usuario encapsula permisos por rol y proyeccion publica', () => {
    const admin = Usuario.fromRow({
      id: 'u-admin',
      email: 'admin@timeqr.app',
      nombre: 'Admin',
      rol: 'admin',
      activo: true,
    });
    const org = Usuario.fromRow({
      id: 'u-org',
      email: 'org@timeqr.app',
      nombre: 'Org',
      rol: 'organizer',
      activo: true,
    });

    expect(admin.esAdmin()).toBe(true);
    expect(admin.puedeGestionarEvento('otro-id')).toBe(true);
    expect(org.puedeGestionarEvento('u-org')).toBe(true);
    expect(org.puedeGestionarEvento('otro-id')).toBe(false);
    expect(org.puedeComprarEntradas()).toBe(false);
    expect(org.toPublico()).toEqual({
      id: 'u-org',
      email: 'org@timeqr.app',
      name: 'Org',
      rol: 'organizer',
    });
  });

  it('Evento encapsula publicacion, cupo, gratuidad y visibilidad', () => {
    const org = Usuario.fromRow({
      id: 'u-org',
      rol: 'organizer',
      activo: true,
    });
    const otro = Usuario.fromRow({
      id: 'u-part',
      rol: 'participant',
      activo: true,
    });

    const evento = Evento.fromRow({
      id: 'ev-1',
      organizador_id: 'u-org',
      estado: 'borrador',
      entradas_disponibles: 10,
      precio: 0,
    });

    expect(evento.estaPublicado()).toBe(false);
    expect(evento.esGratuito()).toBe(true);
    expect(evento.tieneCupo()).toBe(true);
    expect(evento.puedeEmitirEntradas()).toBe(false);
    expect(evento.esVisiblePara(org)).toBe(true);
    expect(evento.esVisiblePara(otro)).toBe(false);
  });

  it('Entrada y Pago navegan relaciones y validan estado para billetera', () => {
    const evento = Evento.fromRow({ id: 'ev-1', nombre: 'Festival' });
    const entrada = Entrada.fromRow({
      id: 'en-1',
      status: 'valida',
      expires_at: new Date('2030-01-01T00:00:00Z'),
      evento,
    });
    const pago = Pago.fromRow({
      id: 'p-1',
      estado: 'aprobado',
      monto: '1250.50',
      usado_at: null,
      entrada,
      evento,
    });

    expect(entrada.estaVigente(new Date('2026-01-01T00:00:00Z'))).toBe(true);
    expect(entrada.esMostrableEnBilletera()).toBe(true);
    expect(pago.esConsumoDisponibleEnBilletera()).toBe(true);
    expect(pago.getMontoNumerico()).toBe(1250.5);
    expect(pago.entrada?.evento?.nombre).toBe('Festival');
  });

  it('Estacionamiento calcula lugares disponibles', () => {
    const est = Estacionamiento.fromRow({
      capacidad: 50,
      ocupados: 50,
      estado: 'disponible',
    });
    expect(est.lugaresDisponibles()).toBe(0);
    expect(est.estaDisponible()).toBe(false);
  });

  it('Estacionamiento registra ingresos y egresos con su ocupacion', () => {
    const est = Estacionamiento.fromRow({
      capacidad: 2,
      ocupados: 1,
      estado: 'disponible',
    });

    expect(est.registrarIngreso()).toEqual({
      ocupados: 2,
      estado: 'lleno',
      libres: 0,
    });
    expect(est.registrarEgreso()).toEqual({
      ocupados: 0,
      estado: 'disponible',
      libres: 2,
    });
  });

  it('Estacionamiento rechaza ingreso si esta cerrado o lleno, y egreso si esta vacio', () => {
    const cerrado = Estacionamiento.fromRow({
      capacidad: 5,
      ocupados: 0,
      estado: 'cerrado',
    });
    const lleno = Estacionamiento.fromRow({
      capacidad: 2,
      ocupados: 2,
      estado: 'lleno',
    });
    const vacio = Estacionamiento.fromRow({
      capacidad: 5,
      ocupados: 0,
      estado: 'disponible',
    });

    expect(cerrado.registrarIngreso()).toBeNull();
    expect(lleno.registrarIngreso()).toBeNull();
    expect(vacio.registrarEgreso()).toBeNull();
  });
});

describe('Tokens de dominio (vigencia y uso)', () => {
  const ahora = new Date('2026-06-01T12:00:00Z');
  const enUnaHora = new Date('2026-06-01T13:00:00Z');
  const hace1Hora = new Date('2026-06-01T11:00:00Z');

  const refresh = (over: Partial<RefreshTokenEntity>) =>
    Object.assign(new RefreshTokenEntity(), {
      revocado: false,
      expires_at: enUnaHora,
      ...over,
    });
  const recupero = (over: Partial<TokenRecuperacionEntity>) =>
    Object.assign(new TokenRecuperacionEntity(), {
      usado: false,
      expires_at: enUnaHora,
      ...over,
    });

  it('refresh token vigente: no revocado y sin vencer', () => {
    expect(refresh({}).estaVigente(ahora)).toBe(true);
  });

  it('refresh token revocado o vencido no esta vigente', () => {
    expect(refresh({ revocado: true }).estaVigente(ahora)).toBe(false);
    expect(refresh({ expires_at: hace1Hora }).estaVigente(ahora)).toBe(false);
  });

  it('refresh token acepta vencimiento como string (lo que devuelve la base en algunos drivers)', () => {
    expect(
      refresh({
        expires_at: enUnaHora.toISOString() as unknown as Date,
      }).estaVigente(ahora),
    ).toBe(true);
  });

  it('token de recuperacion se usa una sola vez y solo hasta vencer', () => {
    expect(recupero({}).puedeUsarse(ahora)).toBe(true);
    expect(recupero({ usado: true }).puedeUsarse(ahora)).toBe(false);
    expect(recupero({ expires_at: hace1Hora }).puedeUsarse(ahora)).toBe(false);
  });
});
