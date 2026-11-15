import { Module, Global, OnModuleInit, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { createPool } from '../config/database';
import { runAutoMigrations } from './auto-migrate';

@Global()
@Module({
  providers: [
    {
      provide: 'DATABASE_POOL',
      useFactory: (config: ConfigService) =>
        createPool(config.getOrThrow<string>('DATABASE_URL')),
      inject: [ConfigService],
    },
  ],
  exports: ['DATABASE_POOL'],
})
export class DatabaseModule implements OnModuleInit {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async onModuleInit(): Promise<void> {
    await runAutoMigrations(this.pool);
  }
}
