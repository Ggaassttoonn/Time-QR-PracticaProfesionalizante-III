// =============================================================================
// ARCHIVO: backend/src/database/entities/index.ts
// FUNCION: Barril de exportacion de todas las entidades TypeORM y arreglo
// ALL_ENTITIES utilizado por DatabaseModule para registrar los repositorios.
// =============================================================================
import { UsuarioEntity } from './usuario.entity';
import { EventoEntity } from './evento.entity';
import { EntradaEntity } from './entrada.entity';
import { PagoEntity } from './pago.entity';
import { CateringEntity } from './catering.entity';
import { EstacionamientoEntity } from './estacionamiento.entity';
import { AccesoEntity } from './acceso.entity';
import { SesionQrEntity } from './sesion-qr.entity';
import { RefreshTokenEntity } from './refresh-token.entity';
import { TokenRecuperacionEntity } from './tokens-recuperacion.entity';
import { WebhookNotificacionEntity } from './webhook-notificacion.entity';

export {
  UsuarioEntity,
  EventoEntity,
  EntradaEntity,
  PagoEntity,
  CateringEntity,
  EstacionamientoEntity,
  AccesoEntity,
  SesionQrEntity,
  RefreshTokenEntity,
  TokenRecuperacionEntity,
  WebhookNotificacionEntity,
};

export * from './types';

export const ALL_ENTITIES = [
  UsuarioEntity,
  EventoEntity,
  EntradaEntity,
  PagoEntity,
  CateringEntity,
  EstacionamientoEntity,
  AccesoEntity,
  SesionQrEntity,
  RefreshTokenEntity,
  TokenRecuperacionEntity,
  WebhookNotificacionEntity,
];
