// =============================================================================
// ARCHIVO: backend/test/migraciones-base-existente.e2e-spec.ts
// FUNCION: Prueba e2e de regresion sobre bases existentes sin schema_migrations.
// Verifica que runAutoMigrations restaure columnas faltantes sin romper datos.
// =============================================================================
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { createPool } from '../src/config/database';
import { runAutoMigrations } from '../src/database/auto-migrate';
import { urlBaseDePruebas } from './support/real-db';

/**
 * Regresion: una base desactualizada, sin tabla schema_migrations, debe quedar
 * igualada al esquema actual. Antes, las migraciones se marcaban como aplicadas
 * sin ejecutarse y faltaban columnas como pagos.usado_at.
 *
 * Usa una base temporal propia para no alterar el esquema de las demas suites.
 */
describe('Migraciones sobre base existente (e2e)', () => {
  const nombreTemporal = `timeqr_mig_${Date.now()}_test`;
  let admin: Pool;
  let pool: Pool;

  beforeAll(async () => {
    const url = new URL(urlBaseDePruebas());
    url.pathname = '/postgres';
    admin = createPool(url.toString());
    // El DROP DATABASE ... WITH (FORCE) del afterAll cierra conexiones
    // inactivas; sin listener, pg emite un 'error' no manejado y Jest falla
    // la suite aunque el test haya pasado.
    admin.on('error', () => {
      // Cierre esperado al eliminar la base temporal con FORCE.
    });
    await admin.query(`CREATE DATABASE ${nombreTemporal}`);

    url.pathname = `/${nombreTemporal}`;
    pool = createPool(url.toString());
    pool.on('error', () => {
      // Cierre esperado al eliminar la base temporal con FORCE.
    });
    const dir = path.join(process.cwd(), 'db', 'migrations');
    for (const file of fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      await pool.query(fs.readFileSync(path.join(dir, file), 'utf8'));
    }
  });

  afterAll(async () => {
    await pool?.end();
    await admin?.query(
      `DROP DATABASE IF EXISTS ${nombreTemporal} WITH (FORCE)`,
    );
    await admin?.end();
  });

  it('restaura columnas faltantes cuando no hay registro de migraciones', async () => {
    await pool.query('DROP TABLE IF EXISTS schema_migrations');
    await pool.query('ALTER TABLE pagos DROP COLUMN IF EXISTS usado_at');

    await runAutoMigrations(pool);

    const { rows } = await pool.query<{ existe: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM information_schema.columns
         WHERE table_name = 'pagos' AND column_name = 'usado_at'
       ) AS existe`,
    );
    expect(rows[0].existe).toBe(true);
  });
});
