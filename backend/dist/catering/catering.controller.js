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
exports.CateringController = void 0;
const common_1 = require("@nestjs/common");
const public_origin_helper_1 = require("../common/helpers/public-origin.helper");
const catering_service_1 = require("./catering.service");
const pagos_service_1 = require("../pagos/pagos.service");
const create_catering_dto_1 = require("./dto/create-catering.dto");
const update_catering_dto_1 = require("./dto/update-catering.dto");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
let CateringController = class CateringController {
    cateringService;
    pagosService;
    constructor(cateringService, pagosService) {
        this.cateringService = cateringService;
        this.pagosService = pagosService;
    }
    async listByEvento(user, eventoId) {
        const catering = await this.cateringService.listByEvento(user, eventoId);
        return { catering };
    }
    async create(user, eventoId, dto) {
        const item = await this.cateringService.create(user, eventoId, dto);
        return { catering: item };
    }
    async list(user, eventoId, categoria) {
        const catering = await this.cateringService.list(user, eventoId, categoria);
        return { catering };
    }
    async getQr(user, id, format, req, res) {
        const origin = (0, public_origin_helper_1.getPublicOrigin)(req);
        if (format === 'png') {
            const buffer = await this.cateringService.getQrBuffer(user, id, origin);
            res.setHeader('Content-Type', 'image/png');
            res.end(buffer);
            return;
        }
        const data = await this.cateringService.getQr(user, id, origin);
        if (format === 'svg') {
            res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
            res.send(data.svg);
            return;
        }
        return data;
    }
    async validarQr(user, id) {
        return this.cateringService.validarQr(user, id);
    }
    async iniciarPago(user, id) {
        const { catering: item } = await this.cateringService.getById(user, id);
        return this.pagosService.iniciarPago(user, 'catering', id, item.nombre, Number(item.precio), item.evento_id);
    }
    async update(user, id, dto) {
        const item = await this.cateringService.update(user, id, dto);
        return { catering: item };
    }
    async remove(user, id) {
        const result = await this.cateringService.remove(user, id);
        return result;
    }
};
exports.CateringController = CateringController;
__decorate([
    (0, common_1.Get)('eventos/:id/catering'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "listByEvento", null);
__decorate([
    (0, common_1.Post)('eventos/:id/catering'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, create_catering_dto_1.CreateCateringDto]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('catering'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('evento_id', new common_1.ParseUUIDPipe({ version: '4', optional: true }))),
    __param(2, (0, common_1.Query)('categoria')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, String]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('catering/:id/qr'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Query)('format')),
    __param(3, (0, common_1.Req)()),
    __param(4, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "getQr", null);
__decorate([
    (0, common_1.Post)('catering/:id/validar-qr'),
    (0, common_1.HttpCode)(200),
    (0, roles_decorator_1.Roles)('admin', 'organizer', 'staff'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "validarQr", null);
__decorate([
    (0, common_1.Post)('catering/:id/pagos'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "iniciarPago", null);
__decorate([
    (0, common_1.Patch)('catering/:id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, update_catering_dto_1.UpdateCateringDto]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('catering/:id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], CateringController.prototype, "remove", null);
exports.CateringController = CateringController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [catering_service_1.CateringService,
        pagos_service_1.PagosService])
], CateringController);
//# sourceMappingURL=catering.controller.js.map