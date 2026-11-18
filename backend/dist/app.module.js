"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const database_module_1 = require("./database/database.module");
const auth_module_1 = require("./auth/auth.module");
const users_module_1 = require("./users/users.module");
const eventos_module_1 = require("./eventos/eventos.module");
const entradas_module_1 = require("./entradas/entradas.module");
const catering_module_1 = require("./catering/catering.module");
const estacionamientos_module_1 = require("./estacionamientos/estacionamientos.module");
const qr_login_module_1 = require("./qr-login/qr-login.module");
const qr_module_1 = require("./qr/qr.module");
const time_module_1 = require("./time/time.module");
const stats_module_1 = require("./stats/stats.module");
const pagos_module_1 = require("./pagos/pagos.module");
const billetera_module_1 = require("./billetera/billetera.module");
const geo_module_1 = require("./geo/geo.module");
const ai_module_1 = require("./ai/ai.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                envFilePath: ['.env.local', '.env'],
                isGlobal: true,
            }),
            database_module_1.DatabaseModule.register(),
            users_module_1.UsersModule,
            auth_module_1.AuthModule,
            eventos_module_1.EventosModule,
            entradas_module_1.EntradasModule,
            catering_module_1.CateringModule,
            estacionamientos_module_1.EstacionamientosModule,
            qr_login_module_1.QrLoginModule,
            qr_module_1.QrModule,
            time_module_1.TimeModule,
            stats_module_1.StatsModule,
            pagos_module_1.PagosModule,
            billetera_module_1.BilleteraModule,
            geo_module_1.GeoModule,
            ai_module_1.AiModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map