import { Pool } from 'pg';
export declare function runAutoMigrations(pool: Pool): Promise<void>;
