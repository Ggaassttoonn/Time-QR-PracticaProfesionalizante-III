"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookNotificacionesRepository = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
let WebhookNotificacionesRepository = class WebhookNotificacionesRepository {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async registrar(input) {
        try {
            await this.pool.query(`INSERT INTO webhook_notificaciones (tipo, payment_id, payload) VALUES ($1, $2, $3)`, [
                input.tipo ?? null,
                input.paymentId ?? null,
                JSON.stringify(input.payload),
            ]);
        }
        catch {
        }
    }
    async marcarProcesada(paymentId) {
        try {
            await this.pool.query(`UPDATE webhook_notificaciones SET estado = 'procesada', processed_at = NOW() WHERE payment_id = $1`, [paymentId]);
        }
        catch {
        }
    }
};
exports.WebhookNotificacionesRepository = WebhookNotificacionesRepository;
exports.WebhookNotificacionesRepository = WebhookNotificacionesRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], WebhookNotificacionesRepository);
//# sourceMappingURL=webhook-notificaciones.repository.js.map