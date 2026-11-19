import {
  Module,
  Global,
  OnModuleInit,
  Inject,
  DynamicModule,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pool } from 'pg';
import { createPool, resolveDatabaseUrl } from '../config/database';
import { runAutoMigrations } from './auto-migrate';
import { ALL_ENTITIES } from './entities';

@Global()
@Module({})
export class DatabaseModule implements OnModuleInit {
  constructor(@Inject('DATABASE_POOL') private readonly pool: Pool) {}

  /**
   * Registra el pool de PostgreSQL y, salvo que `DATABASE_ORM=false`, la capa
   * TypeORM. Las pruebas e2e desactivan TypeORM y usan su propio pool contra
   * una base de pruebas local (E2E_DATABASE_URL).
   */
  static register(): DynamicModule {
    const useOrm = process.env.DATABASE_ORM !== 'false';

    const poolProvider = {
      provide: 'DATABASE_POOL',
      useFactory: (config: ConfigService) =>
        createPool(config.getOrThrow<string>('DATABASE_URL')),
      inject: [ConfigService],
    };

    return {
      module: DatabaseModule,
      imports: useOrm
        ? [
            TypeOrmModule.forRootAsync({
              inject: [ConfigService],
              useFactory: (config: ConfigService) => ({
                type: 'postgres',
                url: resolveDatabaseUrl(
                  config.getOrThrow<string>('DATABASE_URL'),
                ),
                entities: ALL_ENTITIES,
                synchronize: false,
                logging: false,
              }),
            }),
            TypeOrmModule.forFeature(ALL_ENTITIES),
          ]
        : [],
      providers: [poolProvider],
      exports: useOrm ? ['DATABASE_POOL', TypeOrmModule] : ['DATABASE_POOL'],
    };
  }

  async onModuleInit(): Promise<void> {
    // En tests las migraciones las aplica la propia prueba (real-db.ts).
    if (process.env.DATABASE_ORM === 'false') {
      return;
    }
    await runAutoMigrations(this.pool);
  }
}
