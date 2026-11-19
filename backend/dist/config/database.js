"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveDatabaseUrl = resolveDatabaseUrl;
exports.createPool = createPool;
exports.query = query;
exports.transaction = transaction;
const pg_1 = require("pg");
pg_1.types.setTypeParser(1700, (value) => parseFloat(value));
function resolveDatabaseUrl(raw) {
    if (/localhost:5433|127\.0\.0\.1:5433/.test(raw) &&
        process.env.NODE_ENV === 'production') {
        const user = process.env.POSTGRES_USER || 'timeqr';
        const pass = process.env.POSTGRES_PASSWORD || 'timeqr';
        const db = process.env.POSTGRES_DB || 'timeqr';
        console.warn('[database] DATABASE_URL apuntaba a localhost:5433 dentro de produccion; auto-redirigiendo a postgresql://db:5432/' +
            db);
        return `postgresql://${user}:${pass}@db:5432/${db}`;
    }
    return raw;
}
function createPool(connectionString) {
    return new pg_1.Pool({
        connectionString: resolveDatabaseUrl(connectionString),
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
    });
}
async function query(pool, text, params) {
    return pool.query(text, params);
}
async function transaction(pool, fn) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    }
    catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
    finally {
        client.release();
    }
}
//# sourceMappingURL=database.js.map