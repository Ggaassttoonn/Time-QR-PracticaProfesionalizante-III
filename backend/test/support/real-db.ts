// =============================================================================
// ARCHIVO: backend/test/support/real-db.ts
// FUNCION: Utilidades de base de datos PostgreSQL real para las pruebas e2e.
// Valida que E2E_DATABASE_URL sea local y termine en _test, aplica migraciones,
// limpia tablas entre pruebas y provee fabricas de usuarios, eventos y entradas.
// =============================================================================
import * as bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { createPool } from '../../src/config/database';
import { runAutoMigrations } from '../../src/database/auto-migrate';
import { Evento, Usuario } from '../../src/common/domain.types';

type Row = Record<string, unknown>;

/** Todas las tablas de negocio: se vacian entre pruebas. */
const TABLAS = [
  'webhook_notificaciones',
  'pagos',
  'accesos',
  'entradas',
  'estacionamientos',
  'catering',
  'sesiones_qr',
  'tokens_recuperacion',
  'refresh_tokens',
  'eventos',
  'usuarios',
];

/**
 * Devuelve la URL de la base de pruebas. Se niega a continuar si no es una
 * base local cuyo nombre termina en `_test`, para que una prueba nunca toque
 * produccion ni la base de desarrollo.
 */
export function urlBaseDePruebas(): string {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) {
    throw new Error(
      'E2E_DATABASE_URL no esta definida: las pruebas e2e corren contra una base de pruebas local (ver docs/pruebas.md).',
    );
  }
  const parsed = new URL(url);
  const nombre = parsed.pathname.replace(/^\//, '');
  if (
    !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
    !nombre.endsWith('_test')
  ) {
    throw new Error(
      `E2E_DATABASE_URL apunta a "${parsed.hostname}/${nombre}". Solo se permiten bases locales cuyo nombre termina en _test.`,
    );
  }
  return url;
}

/**
 * Crea el pool de pruebas contra PostgreSQL real, aplica las migraciones y
 * vacia las tablas. Cada archivo e2e llama a esto en su `beforeAll`.
 */
export async function crearBaseDePruebas(): Promise<Pool> {
  const pool = createPool(urlBaseDePruebas());
  await runAutoMigrations(pool);
  await resetearBase(pool);
  return pool;
}

export async function resetearBase(pool: Pool): Promise<void> {
  await pool.query(`TRUNCATE ${TABLAS.join(', ')} RESTART IDENTITY CASCADE`);
}

export async function cerrarBaseDePruebas(pool: Pool): Promise<void> {
  await pool.end();
}

export async function leerUsuario(pool: Pool, email: string): Promise<Usuario> {
  const { rows } = await pool.query<Row>(
    'SELECT * FROM usuarios WHERE email = $1',
    [email],
  );
  if (rows.length === 0) {
    throw new Error(`Usuario no encontrado en la base de pruebas: ${email}`);
  }
  return rows[0] as unknown as Usuario;
}

export async function crearUsuario(
  pool: Pool,
  params: { email: string; password: string; nombre?: string; rol?: string },
): Promise<Usuario> {
  const { rows } = await pool.query<Row>(
    'INSERT INTO usuarios (email, password_hash, nombre, rol) VALUES ($1, $2, $3, $4) RETURNING *',
    [
      params.email.toLowerCase(),
      bcrypt.hashSync(params.password, 10),
      params.nombre ?? params.email.split('@')[0],
      params.rol ?? 'participant',
    ],
  );
  return rows[0] as unknown as Usuario;
}

export async function crearEvento(
  pool: Pool,
  params: {
    organizador_id: string;
    nombre?: string;
    lugar?: string;
    direccion?: string | null;
    fecha_hora?: string;
    aforo?: number;
    estado?: string;
    tiene_catering?: boolean;
    tiene_estacionamiento?: boolean;
  },
): Promise<Evento> {
  const { rows } = await pool.query<Row>(
    `INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, direccion, fecha_hora, entradas_disponibles, imagen_url, ticket_imagen_url, precio, tiene_catering, tiene_estacionamiento, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, false), COALESCE($12, false), COALESCE($13::evento_estado, 'borrador'::evento_estado))
     RETURNING *`,
    [
      params.organizador_id,
      params.nombre ?? 'Evento de prueba',
      null,
      params.lugar ?? 'Aula 1',
      params.direccion ?? null,
      new Date(params.fecha_hora ?? '2030-06-01T18:00:00Z'),
      params.aforo ?? 10,
      null,
      null,
      0,
      params.tiene_catering ?? null,
      params.tiene_estacionamiento ?? null,
      params.estado ?? null,
    ],
  );
  return rows[0] as unknown as Evento;
}

export async function crearCatering(
  pool: Pool,
  params: {
    evento_id: string;
    categoria?: string;
    nombre?: string;
    descripcion?: string | null;
    precio?: number;
    activo?: boolean;
  },
): Promise<Row> {
  const { rows } = await pool.query<Row>(
    'INSERT INTO catering (evento_id, categoria, nombre, descripcion, precio, activo) VALUES ($1, $2, $3, $4, $5, COALESCE($6, true)) RETURNING *',
    [
      params.evento_id,
      params.categoria ?? 'Platos',
      params.nombre ?? 'Item de prueba',
      params.descripcion ?? null,
      params.precio ?? 1000,
      params.activo ?? null,
    ],
  );
  return rows[0];
}

export async function crearEstacionamiento(
  pool: Pool,
  params: {
    evento_id?: string;
    nombre?: string;
    lugar?: string;
    capacidad?: number;
    ocupados?: number;
    precio?: number;
    estado?: string;
  },
): Promise<Row> {
  const { rows } = await pool.query<Row>(
    "INSERT INTO estacionamientos (evento_id, nombre, lugar, capacidad, ocupados, precio, estado) VALUES ($1, $2, $3, $4, COALESCE($5, 0), COALESCE($6, 0), COALESCE($7::estacionamiento_estado, 'disponible'::estacionamiento_estado)) RETURNING *",
    [
      params.evento_id ?? null,
      params.nombre ?? 'Playa de prueba',
      params.lugar ?? 'Av. Principal 123',
      params.capacidad ?? 100,
      params.ocupados ?? null,
      params.precio ?? 2500,
      params.estado ?? null,
    ],
  );
  return rows[0];
}

export type TablaDePruebas =
  | 'usuarios'
  | 'eventos'
  | 'entradas'
  | 'accesos'
  | 'sesiones_qr'
  | 'tokens_recuperacion'
  | 'refresh_tokens'
  | 'catering'
  | 'estacionamientos'
  | 'pagos';

/** Lee una tabla completa para verificar el estado que dejo un endpoint. */
export async function tabla(
  pool: Pool,
  nombre: TablaDePruebas,
): Promise<Row[]> {
  if (!TABLAS.includes(nombre)) {
    throw new Error(`Tabla no permitida en pruebas: ${nombre}`);
  }
  const { rows } = await pool.query<Row>(`SELECT * FROM ${nombre}`);
  return rows;
}

export async function crearEntrada(
  pool: Pool,
  params: {
    evento_id: string;
    titular_id: string;
    status?: string;
  },
): Promise<Row> {
  const { rows } = await pool.query<Row>(
    `INSERT INTO entradas (token, evento_id, titular_id, status, expires_at)
     VALUES (gen_random_uuid(), $1, $2, COALESCE($3::entrada_status, 'valida'::entrada_status), NOW() + interval '1 day')
     RETURNING *`,
    [params.evento_id, params.titular_id, params.status ?? null],
  );
  return rows[0];
}

export async function crearPago(
  pool: Pool,
  params: {
    usuario_id: string;
    concepto: 'evento' | 'catering' | 'estacionamiento';
    monto: number;
    referencia_id?: string | null;
    evento_id?: string | null;
    entrada_id?: string | null;
  },
): Promise<Row> {
  const { rows } = await pool.query<Row>(
    `INSERT INTO pagos (usuario_id, concepto, monto, referencia_id, evento_id, entrada_id, estado)
     VALUES ($1, $2, $3, $4, $5, $6, 'aprobado')
     RETURNING *`,
    [
      params.usuario_id,
      params.concepto,
      params.monto,
      params.referencia_id ?? null,
      params.evento_id ?? null,
      params.entrada_id ?? null,
    ],
  );
  return rows[0];
}
