import { Pool } from 'pg';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Aplica los archivos de db/migrations/*.sql en orden, una sola vez cada uno.
 * Cada archivo aplicado queda registrado en `schema_migrations`.
 *
 * Bases existentes: antes de existir el registro, las migraciones se
 * reaplicaban en cada arranque. Si la base ya tiene tablas y el registro recien
 * se crea, se marcan como aplicados todos los archivos actuales (ya corrieron).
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

    const existiaRegistro = await tablaExiste(pool, 'schema_migrations');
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

    if (!existiaRegistro && (await tablaExiste(pool, 'usuarios'))) {
      // Base previa al registro: sus tablas ya existen. Se registran sin ejecutar.
      for (const file of files) {
        await registrar(pool, file);
      }
      console.log(
        `[migrations] Base existente: ${files.length} migraciones registradas sin reaplicar.`,
      );
      return;
    }

    let nuevas = 0;
    for (const file of files) {
      if (aplicadas.has(file)) continue;
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      // Cada archivo puede traer su propio BEGIN/COMMIT: se ejecuta tal cual y
      // se registra cuando termina bien. Las migraciones usan IF NOT EXISTS,
      // asi que un corte entre ambos pasos no rompe la siguiente ejecucion.
      await pool.query(sql);
      await registrar(pool, file);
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

async function registrar(pool: Pool, name: string): Promise<void> {
  await pool.query(
    'INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
    [name],
  );
}

async function tablaExiste(pool: Pool, tabla: string): Promise<boolean> {
  const { rows } = await pool.query<{ existe: boolean }>(
    'SELECT to_regclass($1) IS NOT NULL AS existe',
    [`public.${tabla}`],
  );
  return rows[0]?.existe === true;
}
