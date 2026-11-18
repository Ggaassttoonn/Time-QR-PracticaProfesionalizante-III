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
exports.PagosController = void 0;
const common_1 = require("@nestjs/common");
const pagos_service_1 = require("./pagos.service");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
let PagosController = class PagosController {
    pagosService;
    constructor(pagosService) {
        this.pagosService = pagosService;
    }
    async iniciar(user, eventoId) {
        return this.pagosService.iniciar(user, eventoId);
    }
    async listarTarjetas(user) {
        return this.pagosService.listarTarjetas(user);
    }
    async eliminarTarjeta(user, cardId) {
        return this.pagosService.eliminarTarjeta(user, cardId);
    }
    async obtenerEstado(user, id) {
        return this.pagosService.obtenerEstado(user, id);
    }
    async procesarTarjeta(user, id, body) {
        return this.pagosService.procesarTarjeta(user, id, body);
    }
    async checkoutDineroEnCuenta(user, id) {
        return this.pagosService.checkoutDineroEnCuenta(user, id);
    }
    async cancelarEntrada(user, token) {
        return this.pagosService.cancelarEntrada(user, token);
    }
    async cancelarPago(user, id) {
        return this.pagosService.cancelarPago(user, id);
    }
    async webhook(body, headers, query) {
        return this.pagosService.webhook(body, headers, query);
    }
};
exports.PagosController = PagosController;
__decorate([
    (0, common_1.Post)('eventos/:id/pagos'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "iniciar", null);
__decorate([
    (0, common_1.Get)('pagos/tarjetas'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "listarTarjetas", null);
__decorate([
    (0, common_1.Delete)('pagos/tarjetas/:cardId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('cardId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "eliminarTarjeta", null);
__decorate([
    (0, common_1.Get)('pagos/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "obtenerEstado", null);
__decorate([
    (0, common_1.Post)('pagos/:id/procesar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "procesarTarjeta", null);
__decorate([
    (0, common_1.Post)('pagos/:id/checkout-cuenta'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "checkoutDineroEnCuenta", null);
__decorate([
    (0, common_1.Post)('entrada/:token/cancelar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('token', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "cancelarEntrada", null);
__decorate([
    (0, common_1.Post)('pagos/:id/cancelar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "cancelarPago", null);
__decorate([
    (0, common_1.Post)('pagos/webhook'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Headers)()),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], PagosController.prototype, "webhook", null);
exports.PagosController = PagosController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [pagos_service_1.PagosService])
], PagosController);
//# sourceMappingURL=pagos.controller.js.map