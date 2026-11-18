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
exports.EstacionamientosController = void 0;
const common_1 = require("@nestjs/common");
const public_origin_helper_1 = require("../common/helpers/public-origin.helper");
const estacionamientos_service_1 = require("./estacionamientos.service");
const pagos_service_1 = require("../pagos/pagos.service");
const create_estacionamiento_dto_1 = require("./dto/create-estacionamiento.dto");
const update_estacionamiento_dto_1 = require("./dto/update-estacionamiento.dto");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
const ESTADOS = ['disponible', 'lleno', 'cerrado'];
const ACCIONES_QR = ['ingreso', 'egreso'];
let EstacionamientosController = class EstacionamientosController {
    estacionamientosService;
    pagosService;
    constructor(estacionamientosService, pagosService) {
        this.estacionamientosService = estacionamientosService;
        this.pagosService = pagosService;
    }
    async list(estado, search, eventoId) {
        if (estado && !ESTADOS.includes(estado)) {
            throw new common_1.BadRequestException('Estado invalido');
        }
        const estacionamientos = await this.estacionamientosService.list(estado, search, eventoId);
        return { estacionamientos };
    }
    async listByEvento(user, eventoId) {
        const estacionamientos = await this.estacionamientosService.listByEvento(user, eventoId);
        return { estacionamientos };
    }
    async getById(id) {
        const estacionamiento = await this.estacionamientosService.getById(id);
        return { estacionamiento };
    }
    async getQr(id, format, req, res) {
        const origin = (0, public_origin_helper_1.getPublicOrigin)(req);
        if (format === 'png') {
            const buffer = await this.estacionamientosService.getQrBuffer(id, origin);
            res.setHeader('Content-Type', 'image/png');
            res.end(buffer);
            return;
        }
        const data = await this.estacionamientosService.getQr(id, origin);
        if (format === 'svg') {
            res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
            res.send(data.svg);
            return;
        }
        return data;
    }
    async validarQr(user, id, body) {
        const accionRaw = body?.accion ?? 'ingreso';
        if (!ACCIONES_QR.includes(accionRaw)) {
            throw new common_1.BadRequestException('accion invalida');
        }
        return this.estacionamientosService.validarQr(user, id, accionRaw);
    }
    async iniciarPago(user, id) {
        const item = await this.estacionamientosService.getById(id);
        return this.pagosService.iniciarPago(user, 'estacionamiento', id, item.nombre, Number(item.precio ?? 0), item.evento_id);
    }
    async iniciarPagoLugar(user, id, body) {
        let precio = Number(body?.precio ?? 0);
        let eventoId = body?.eventoId ?? null;
        if (body?.estacionamientoId) {
            const estacionamiento = await this.estacionamientosService.getById(body.estacionamientoId);
            precio = Number(estacionamiento.precio ?? 0);
            eventoId = estacionamiento.evento_id ?? eventoId;
        }
        const rawNombre = typeof body?.nombre === 'string' && body.nombre.trim()
            ? body.nombre.trim().slice(0, 60)
            : id;
        const titulo = /^lugar\b/i.test(rawNombre)
            ? rawNombre
            : `Lugar ${rawNombre}`;
        return this.pagosService.iniciarPago(user, 'estacionamiento', `lugar-${rawNombre}`, titulo, precio, eventoId);
    }
    async create(user, dto) {
        const estacionamiento = await this.estacionamientosService.create(user, dto);
        return { estacionamiento };
    }
    async update(user, id, dto) {
        const estacionamiento = await this.estacionamientosService.update(user, id, dto);
        return { estacionamiento };
    }
    async remove(user, id) {
        const result = await this.estacionamientosService.remove(user, id);
        return result;
    }
};
exports.EstacionamientosController = EstacionamientosController;
__decorate([
    (0, common_1.Get)('estacionamientos'),
    __param(0, (0, common_1.Query)('estado')),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('evento_id', new common_1.ParseUUIDPipe({ version: '4', optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('eventos/:id/estacionamientos'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "listByEvento", null);
__decorate([
    (0, common_1.Get)('estacionamientos/:id'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "getById", null);
__decorate([
    (0, common_1.Get)('estacionamientos/:id/qr'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Query)('format')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "getQr", null);
__decorate([
    (0, common_1.Post)('estacionamientos/:id/validar-qr'),
    (0, common_1.HttpCode)(200),
    (0, roles_decorator_1.Roles)('admin', 'organizer', 'staff'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "validarQr", null);
__decorate([
    (0, common_1.Post)('estacionamientos/:id/pagos'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "iniciarPago", null);
__decorate([
    (0, common_1.Post)('estacionamientos/lugares/:id/pagos'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "iniciarPagoLugar", null);
__decorate([
    (0, common_1.Post)('estacionamientos'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario,
        create_estacionamiento_dto_1.CreateEstacionamientoDto]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)('estacionamientos/:id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, update_estacionamiento_dto_1.UpdateEstacionamientoDto]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)('estacionamientos/:id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EstacionamientosController.prototype, "remove", null);
exports.EstacionamientosController = EstacionamientosController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [estacionamientos_service_1.EstacionamientosService,
        pagos_service_1.PagosService])
], EstacionamientosController);
//# sourceMappingURL=estacionamientos.controller.js.map