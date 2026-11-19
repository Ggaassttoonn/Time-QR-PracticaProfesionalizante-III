import { Pool, PoolClient, QueryResult, QueryResultRow, types } from 'pg';

// NUMERIC (precios, montos) llega como string desde PostgreSQL; se convierte a
// number para que la API devuelva importes como numeros en JSON.
types.setTypeParser(1700, (value: string) => parseFloat(value));

export function resolveDatabaseUrl(raw: string): string {
  // Si esta corriendo dentro de un contenedor Docker donde 'localhost:5433' fallaria,
  // y existe el entorno de docker-compose, redirigir automaticamente al contenedor 'db:5432'.
  if (
    /localhost:5433|127\.0\.0\.1:5433/.test(raw) &&
    process.env.NODE_ENV === 'production'
  ) {
    const user = process.env.POSTGRES_USER || 'timeqr';
    const pass = process.env.POSTGRES_PASSWORD || 'timeqr';
    const db = process.env.POSTGRES_DB || 'timeqr';
    console.warn(
      '[database] DATABASE_URL apuntaba a localhost:5433 dentro de produccion; auto-redirigiendo a postgresql://db:5432/' +
        db,
    );
    return `postgresql://${user}:${pass}@db:5432/${db}`;
  }
  return raw;
}

export function createPool(connectionString: string): Pool {
  return new Pool({
    connectionString: resolveDatabaseUrl(connectionString),
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
}

export async function query<T extends QueryResultRow>(
  pool: Pool,
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function transaction<T>(
  pool: Pool,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
