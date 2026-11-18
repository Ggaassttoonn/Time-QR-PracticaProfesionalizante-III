import { Module, Global, OnModuleInit, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pool } from 'pg';
import { createPool, resolveDatabaseUrl } from '../config/database';
import { runAutoMigrations } from './auto-migrate';
import { ALL_ENTITIES } from './entities';

@Global()
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: resolveDatabaseUrl(config.getOrThrow<string>('DATABASE_URL')),
        entities: ALL_ENTITIES,
        synchronize: false,
        logging: false,
      }),
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
  ],
  providers: [
    {
      provide: 'DATABASE_POOL',
      useFactory: (config: ConfigService) =>
        createPool(config.getOrThrow<string>('DATABASE_URL')),
      inject: [ConfigService],
    },
  ],
  exports: ['DATABASE_POOL', TypeOrmModule],
})
export class DatabaseModule implements OnModuleInit {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  async onModuleInit(): Promise<void> {
    await runAutoMigrations(this.pool);
  }
}
