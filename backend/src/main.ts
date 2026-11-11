import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { readFileSync } from 'node:fs';
import { AppModule } from './app.module';
import { setupApp } from './config/setup-app';

/**
 * Permite servir HTTPS directamente desde Node (sin reverse proxy) cuando
 * TLS_KEY_PATH/TLS_CERT_PATH estan definidos. Util en el servidor actual,
 * donde no hay acceso root para instalar un proxy ni abrir el puerto 443.
 */
function loadHttpsOptions() {
  const keyPath = process.env.TLS_KEY_PATH;
  const certPath = process.env.TLS_CERT_PATH;
  if (!keyPath || !certPath) return undefined;
  return {
    key: readFileSync(keyPath),
    cert: readFileSync(certPath),
  };
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    httpsOptions: loadHttpsOptions(),
  });
  setupApp(app);

  await app.listen(process.env.PORT ?? 3000);
  console.log(`Backend Time QR corriendo en ${await app.getUrl()}/api`);
}
void bootstrap();
