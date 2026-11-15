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
        for (const file of files) {
            const sql = node_fs_1.default.readFileSync(node_path_1.default.join(migrationsDir, file), 'utf8');
            await pool.query(sql);
        }
        console.log(`[migrations] ${files.length} migraciones verificadas/aplicadas correctamente.`);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[migrations] Error ejecutando migraciones automaticas: ${message}`);
    }
}
//# sourceMappingURL=auto-migrate.js.map