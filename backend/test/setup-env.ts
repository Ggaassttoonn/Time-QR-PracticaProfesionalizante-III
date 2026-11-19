/**
 * Se ejecuta antes de cargar los modulos de la aplicacion en las pruebas e2e.
 * Desactiva TypeORM: las pruebas e2e usan el pool de una base de pruebas local
 * (E2E_DATABASE_URL, ver real-db.ts) y nunca la base de `.env.local` ni produccion.
 */
process.env.NODE_ENV = 'test';
process.env.DATABASE_ORM = 'false';
process.env.JWT_SECRET = 'secreto-de-pruebas-time-qr';
process.env.JWT_EXPIRES_IN = '60m';
