import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './config/setup-app';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  setupApp(app);

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
  console.log(`Backend Time QR corriendo en ${await app.getUrl()}/api`);
}
void bootstrap();

