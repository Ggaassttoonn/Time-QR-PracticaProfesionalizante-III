"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const setup_app_1 = require("./config/setup-app");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    (0, setup_app_1.setupApp)(app);
    await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
    console.log(`Backend Time QR corriendo en ${await app.getUrl()}/api`);
}
void bootstrap();
//# sourceMappingURL=main.js.map