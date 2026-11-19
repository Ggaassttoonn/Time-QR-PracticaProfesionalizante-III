import { Pool } from 'pg';
export declare function resolveDatabaseUrl(raw: string): string;
export declare function createPool(connectionString: string): Pool;
