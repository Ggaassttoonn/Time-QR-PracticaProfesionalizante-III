// =============================================================================
// ARCHIVO: backend/src/database/database.module.ts
// FUNCION: Modulo global de conexion a PostgreSQL (Pool pg + TypeORM).
// Al iniciar el backend (onModuleInit), ejecuta automaticamente las migraciones
// pendientes mediante runAutoMigrations() salvo en entorno de test.
// =============================================================================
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
   * Registra el pool de PostgreSQL (para el acceso SQL que aun no migra a
   * TypeORM) y la capa TypeORM con las entidades de dominio.
   */
  static register(): DynamicModule {
    const poolProvider = {
      provide: 'DATABASE_POOL',
      useFactory: (config: ConfigService) =>
        createPool(config.getOrThrow<string>('DATABASE_URL')),
      inject: [ConfigService],
    };

    return {
      module: DatabaseModule,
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
      providers: [poolProvider],
      exports: ['DATABASE_POOL', TypeOrmModule],
    };
  }

  async onModuleInit(): Promise<void> {
    // En tests las migraciones las aplica una sola vez el arnes (real-db.ts) y
    // luego vacia las tablas; volver a migrar sembraria datos demo otra vez.
    if (process.env.NODE_ENV === 'test') return;
    await runAutoMigrations(this.pool);
  }
}
