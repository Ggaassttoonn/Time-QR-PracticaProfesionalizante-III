export type Rol = 'admin' | 'organizer' | 'staff' | 'participant';
export type EventoEstado = 'borrador' | 'publicado' | 'cancelado';
export type EntradaStatus = 'valida' | 'usada' | 'expirada' | 'cancelada';
export type PagoEstado = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';
export type AccesoResultado = 'aceptada' | 'rechazada' | 'usada' | 'expirada';
export type SesionQrStatus = 'pending' | 'approved' | 'expired';
export type EstacionamientoEstado = 'disponible' | 'lleno' | 'cerrado';

export type Usuario = {
  id: string;
  email: string;
  password_hash: string;
  nombre: string;
  rol: Rol;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
};

export type UsuarioPublico = {
  id: string;
  email: string;
  name: string;
  rol: Rol;
};

export type Evento = {
  id: string;
  organizador_id: string;
  nombre: string;
  descripcion: string | null;
  lugar: string;
  direccion?: string | null;
  fecha_hora: Date;
  entradas_disponibles?: number;
  aforo?: number;
  imagen_url: string | null;
  ticket_imagen_url: string | null;
  precio: string | number;
  estado: EventoEstado;
  tiene_catering: boolean;
  tiene_estacionamiento: boolean;
  created_at: Date;
  updated_at: Date;
};

export type Catering = {
  id: string;
  evento_id: string;
  categoria: string;
  nombre: string;
  descripcion: string | null;
  precio: string | number;
  imagen_url?: string | null;
  activo: boolean;
  created_at: Date;
  updated_at: Date;
};

export type EstacionamientoZona = {
  id: string;
  nombre?: string;
  x: number;
  y: number;
  ocupado: boolean;
};

export type Estacionamiento = {
  id: string;
  evento_id: string | null;
  nombre: string;
  lugar: string;
  capacidad: number;
  ocupados: number;
  precio: string | number;
  estado: EstacionamientoEstado;
  zonas?: EstacionamientoZona[] | null;
  created_at: Date;
  updated_at: Date;
};

export type Entrada = {
  id: string;
  token: string;
  evento_id: string;
  titular_id: string;
  status: EntradaStatus;
  created_at: Date;
  expires_at: Date;
  used_at: Date | null;
};

export type Pago = {
  id: string;
  concepto: string;
  referencia_id: string | null;
  evento_id: string | null;
  usuario_id: string;
  entrada_id: string | null;
  monto: string | number;
  estado: PagoEstado;
  mp_preference_id: string | null;
  mp_payment_id: string | null;
  mp_refund_id: string | null;
  reembolsado_at: Date | null;
  detalle: string | null;
  usado_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

export type Acceso = {
  id: string;
  entrada_id: string;
  evento_id: string;
  operador_id: string;
  resultado: AccesoResultado;
  detalle: string | null;
  created_at: Date;
};

export type SesionQr = {
  id: string;
  token: string;
  usuario_id: string | null;
  status: SesionQrStatus;
  created_at: Date;
  expires_at: Date;
};

export type JwtPayload = {
  sub: string;
  email: string;
  rol: Rol;
  iat: number;
  exp: number;
};
