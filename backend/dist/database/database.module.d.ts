import { OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
export declare class DatabaseModule implements OnModuleInit {
    private readonly pool;
    constructor(pool: Pool);
    onModuleInit(): Promise<void>;
}
