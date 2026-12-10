// =============================================================================
// ARCHIVO: backend/src/database/auto-migrate.ts
// FUNCION: Motor de auto-migraciones SQL al arrancar el servidor NestJS.
// Crea la tabla de control "schema_migrations", revisa que archivos .sql de
// backend/db/migrations/ faltan aplicar y los ejecuta en orden una sola vez.
// =============================================================================
import { Pool } from 'pg';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Aplica los archivos de db/migrations/*.sql en orden, una sola vez cada uno.
 * Cada archivo aplicado queda registrado en `schema_migrations`.
 *
 * Bases existentes sin registro: se ejecutan todos los archivos. Esto es seguro
 * porque todas las migraciones son reejecutables (IF NOT EXISTS, guardas
 * WHERE NOT EXISTS / ON CONFLICT, bloques DO condicionales) y el backend
 * anterior ya las reejecutaba en cada arranque. No se marca nada como aplicado
 * sin ejecutarlo: una base desactualizada queda igualada al esquema actual.
 */
export async function runAutoMigrations(pool: Pool): Promise<void> {
  const candidates = [
    path.join(process.cwd(), 'db', 'migrations'),
    path.join(process.cwd(), 'backend', 'db', 'migrations'),
    path.join(__dirname, '..', '..', 'db', 'migrations'),
    '/app/backend/db/migrations',
  ];

  const migrationsDir = candidates.find((dir) => fs.existsSync(dir));
  if (!migrationsDir) {
    console.warn('[migrations] No se encontro directorio de migraciones.');
    return;
  }

  try {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const { rows } = await pool.query<{ name: string }>(
      'SELECT name FROM schema_migrations',
    );
    const aplicadas = new Set(rows.map((r) => r.name));

    let nuevas = 0;
    for (const file of files) {
      if (aplicadas.has(file)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      // Cada archivo puede traer su propio BEGIN/COMMIT: se ejecuta tal cual y
      // se registra cuando termina bien. Las migraciones usan IF NOT EXISTS,
      // asi que un corte entre ambos pasos no rompe la siguiente ejecucion.
      await pool.query(sql);
      await pool.query(
        'INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
        [file],
      );
      nuevas++;
    }
    console.log(
      `[migrations] ${nuevas} migraciones nuevas aplicadas (${files.length} en total).`,
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `[migrations] Error ejecutando migraciones automaticas: ${message}`,
    );
  }
}
