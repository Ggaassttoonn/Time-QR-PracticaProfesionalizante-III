import { Pool } from 'pg';
import fs from 'node:fs';
import path from 'node:path';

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

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await pool.query(sql);
    }
    console.log(
      `[migrations] ${files.length} migraciones verificadas/aplicadas correctamente.`,
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(
      `[migrations] Error ejecutando migraciones automaticas: ${message}`,
    );
  }
}
