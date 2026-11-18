import { OnModuleInit, DynamicModule } from '@nestjs/common';
import { Pool } from 'pg';
export declare class DatabaseModule implements OnModuleInit {
    private readonly pool;
    constructor(pool: Pool);
    static register(): DynamicModule;
    onModuleInit(): Promise<void>;
}
