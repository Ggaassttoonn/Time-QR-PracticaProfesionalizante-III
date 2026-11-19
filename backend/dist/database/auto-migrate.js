"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runAutoMigrations = runAutoMigrations;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
async function runAutoMigrations(pool) {
    const candidates = [
        node_path_1.default.join(process.cwd(), 'db', 'migrations'),
        node_path_1.default.join(process.cwd(), 'backend', 'db', 'migrations'),
        node_path_1.default.join(__dirname, '..', '..', 'db', 'migrations'),
        '/app/backend/db/migrations',
    ];
    const migrationsDir = candidates.find((dir) => node_fs_1.default.existsSync(dir));
    if (!migrationsDir) {
        console.warn('[migrations] No se encontro directorio de migraciones.');
        return;
    }
    try {
        const files = node_fs_1.default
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
        const { rows } = await pool.query('SELECT name FROM schema_migrations');
        const aplicadas = new Set(rows.map((r) => r.name));
        if (!existiaRegistro && (await tablaExiste(pool, 'usuarios'))) {
            for (const file of files) {
                await registrar(pool, file);
            }
            console.log(`[migrations] Base existente: ${files.length} migraciones registradas sin reaplicar.`);
            return;
        }
        let nuevas = 0;
        for (const file of files) {
            if (aplicadas.has(file))
                continue;
            const sql = node_fs_1.default.readFileSync(node_path_1.default.join(migrationsDir, file), 'utf8');
            await pool.query(sql);
            await registrar(pool, file);
            nuevas++;
        }
        console.log(`[migrations] ${nuevas} migraciones nuevas aplicadas (${files.length} en total).`);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[migrations] Error ejecutando migraciones automaticas: ${message}`);
    }
}
async function registrar(pool, name) {
    await pool.query('INSERT INTO schema_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING', [name]);
}
async function tablaExiste(pool, tabla) {
    const { rows } = await pool.query('SELECT to_regclass($1) IS NOT NULL AS existe', [`public.${tabla}`]);
    return rows[0]?.existe === true;
}
//# sourceMappingURL=auto-migrate.js.map