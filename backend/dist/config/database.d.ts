import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
export declare function resolveDatabaseUrl(raw: string): string;
export declare function createPool(connectionString: string): Pool;
export declare function query<T extends QueryResultRow>(pool: Pool, text: string, params?: unknown[]): Promise<QueryResult<T>>;
export declare function transaction<T>(pool: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T>;
