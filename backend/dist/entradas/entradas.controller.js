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
exports.EntradasController = void 0;
const common_1 = require("@nestjs/common");
const public_origin_helper_1 = require("../common/helpers/public-origin.helper");
const entradas_service_1 = require("./entradas.service");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
const ENTRADA_STATUSES = [
    'valida',
    'usada',
    'expirada',
    'cancelada',
];
let EntradasController = class EntradasController {
    entradasService;
    constructor(entradasService) {
        this.entradasService = entradasService;
    }
    async create(user, eventoId) {
        const entrada = await this.entradasService.create(user, eventoId);
        const entradaConNombre = await this.entradasService.findByToken(entrada.token);
        return { entrada: entradaConNombre };
    }
    async list(user, eventoId, status) {
        const validStatus = status && ENTRADA_STATUSES.includes(status)
            ? status
            : undefined;
        return this.entradasService.list(user, eventoId, validStatus);
    }
    async findByToken(token) {
        return this.entradasService.findByToken(token);
    }
    async getQr(token, format, req, res) {
        const origin = (0, public_origin_helper_1.getPublicOrigin)(req);
        if (format === 'png') {
            const buffer = await this.entradasService.generarQrBuffer(token, origin);
            res.setHeader('Content-Type', 'image/png');
            res.end(buffer);
            return;
        }
        const data = await this.entradasService.generarQr(token, origin);
        if (format === 'svg') {
            res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
            res.send(data.svg);
            return;
        }
        return data;
    }
    async usar(user, token) {
        return this.entradasService.usar(user, token);
    }
    async expirar(user, token) {
        return this.entradasService.expirar(user, token);
    }
};
exports.EntradasController = EntradasController;
__decorate([
    (0, common_1.Post)('eventos/:id/entradas'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('entradas'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('evento_id', new common_1.ParseUUIDPipe({ version: '4', optional: true }))),
    __param(2, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, String]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('entrada/:token'),
    __param(0, (0, common_1.Param)('token', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "findByToken", null);
__decorate([
    (0, common_1.Get)('entrada/:token/qr'),
    __param(0, (0, common_1.Param)('token', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Query)('format')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "getQr", null);
__decorate([
    (0, common_1.Post)('entrada/:token/usar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('admin', 'organizer', 'staff'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('token', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "usar", null);
__decorate([
    (0, common_1.Post)('entrada/:token/expirar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('token', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EntradasController.prototype, "expirar", null);
exports.EntradasController = EntradasController = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [entradas_service_1.EntradasService])
], EntradasController);
//# sourceMappingURL=entradas.controller.js.map