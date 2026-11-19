/**
 * Se ejecuta antes de cargar los modulos de la aplicacion en las pruebas e2e.
 * Apunta DATABASE_URL (usado por TypeORM y por el pool) a la base de pruebas
 * local E2E_DATABASE_URL. Si no hay una base de pruebas valida, la suite falla:
 * nunca se conecta a la base de `.env.local` ni a produccion.
 */
import { urlBaseDePruebas } from './support/real-db';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = urlBaseDePruebas();
process.env.JWT_SECRET = 'secreto-de-pruebas-time-qr';
process.env.JWT_EXPIRES_IN = '60m';
