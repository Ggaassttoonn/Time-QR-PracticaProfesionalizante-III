// =============================================================================
// ARCHIVO: backend/src/common/domain.types.ts
// FUNCION: Punto unico de re-exportacion de las entidades y tipos del dominio
// (Usuario, Evento, Entrada, Catering, Estacionamiento, Pago, Rol, estados, etc.).
// =============================================================================
export {
  UsuarioEntity as Usuario,
  EventoEntity as Evento,
  CateringEntity as Catering,
  EstacionamientoEntity as Estacionamiento,
  EntradaEntity as Entrada,
  PagoEntity as Pago,
  AccesoEntity as Acceso,
  SesionQrEntity as SesionQr,
} from '../database/entities';

export type {
  Rol,
  EventoEstado,
  EntradaStatus,
  PagoEstado,
  AccesoResultado,
  SesionQrStatus,
  EstacionamientoEstado,
  UsuarioPublico,
  EstacionamientoZona,
  JwtPayload,
} from '../database/entities/types';
