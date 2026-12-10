// =============================================================================
// ARCHIVO: backend/src/database/entities/types.ts
// FUNCION: Tipos TypeScript de enumeraciones y estructuras del modelo de datos
// (Rol, estados de eventos/entradas/pagos, UsuarioPublico, zonas y JwtPayload).
// =============================================================================
export type Rol = 'admin' | 'organizer' | 'staff' | 'participant';
export type EventoEstado = 'borrador' | 'publicado' | 'cancelado';
export type EntradaStatus = 'valida' | 'usada' | 'expirada' | 'cancelada';
export type PagoEstado = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';
export type AccesoResultado = 'aceptada' | 'rechazada' | 'usada' | 'expirada';
export type SesionQrStatus = 'pending' | 'approved' | 'expired';
export type EstacionamientoEstado = 'disponible' | 'lleno' | 'cerrado';

export type UsuarioPublico = {
  id: string;
  email: string;
  name: string;
  rol: Rol;
};

export type EstacionamientoZona = {
  id: string;
  nombre?: string;
  x: number;
  y: number;
  ocupado: boolean;
};

export type JwtPayload = {
  sub: string;
  email: string;
  rol: Rol;
  iat: number;
  exp: number;
};
