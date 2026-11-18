/**
 * Se ejecuta antes de cargar los modulos de la aplicacion en las pruebas e2e.
 * Desactiva TypeORM para que la suite use unicamente el FakePool en memoria y
 * nunca se conecte a la base configurada en `.env.local` ni a produccion.
 */
process.env.NODE_ENV = 'test';
process.env.DATABASE_ORM = 'false';
process.env.JWT_SECRET = 'secreto-de-pruebas-time-qr';
process.env.JWT_EXPIRES_IN = '60m';
