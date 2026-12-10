// =============================================================================
// ARCHIVO: backend/test/migraciones.e2e-spec.ts
// FUNCION: Prueba e2e de idempotencia del motor de auto-migraciones SQL.
// Verifica que cada archivo .sql se registre una sola vez en schema_migrations.
// =============================================================================
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { runAutoMigrations } from '../src/database/auto-migrate';
import { crearBaseDePruebas, cerrarBaseDePruebas } from './support/real-db';

describe('Migraciones (e2e)', () => {
  let pool: Pool;

  beforeAll(async () => {
    pool = await crearBaseDePruebas();
  });

  afterAll(async () => {
    await cerrarBaseDePruebas(pool);
  });

  it('registra cada archivo de migracion una sola vez', async () => {
    const dir = path.join(process.cwd(), 'db', 'migrations');
    const total = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).length;

    await runAutoMigrations(pool);
    await runAutoMigrations(pool);

    const { rows } = await pool.query<{ n: number }>(
      'SELECT COUNT(*)::int AS n FROM schema_migrations',
    );
    expect(rows[0].n).toBe(total);
  });
});
