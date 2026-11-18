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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventosController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const path_1 = __importDefault(require("path"));
const crypto_1 = require("crypto");
const eventos_service_1 = require("./eventos.service");
const create_evento_dto_1 = require("./dto/create-evento.dto");
const update_evento_dto_1 = require("./dto/update-evento.dto");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
const EVENTO_ESTADOS = ['borrador', 'publicado', 'cancelado'];
const ALLOWED_MEDIA_MIMES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/avif',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'video/x-msvideo',
    'video/mpeg',
    'video/3gpp',
];
function randomMediaName(file) {
    const ext = path_1.default.extname(file.originalname).toLowerCase() ||
        (file.mimetype.startsWith('video/') ? '.mp4' : '.png');
    return `${Date.now()}-${(0, crypto_1.randomBytes)(6).toString('hex')}${ext}`;
}
let EventosController = class EventosController {
    eventosService;
    constructor(eventosService) {
        this.eventosService = eventosService;
    }
    async list(user, estado) {
        const validEstado = estado && EVENTO_ESTADOS.includes(estado)
            ? estado
            : undefined;
        const eventos = await this.eventosService.list(user, validEstado);
        return { eventos };
    }
    async create(user, dto) {
        const evento = await this.eventosService.create(user, dto);
        return { evento };
    }
    async getById(user, id) {
        const evento = await this.eventosService.getById(user, id);
        return { evento };
    }
    async update(user, id, dto) {
        const evento = await this.eventosService.update(user, id, dto);
        return { evento };
    }
    async publicar(user, id) {
        const evento = await this.eventosService.publicar(user, id);
        return { evento };
    }
    async cancelar(user, id) {
        const evento = await this.eventosService.cancelar(user, id);
        return { evento };
    }
    async updateImagen(user, id, file) {
        if (!file) {
            throw new common_1.BadRequestException('Debe enviar un archivo de imagen, GIF o video');
        }
        const evento = await this.eventosService.updateImagen(user, id, `/api/uploads/${file.filename}`);
        return { evento };
    }
    async updateTicketImagen(user, id, file) {
        if (!file) {
            throw new common_1.BadRequestException('Debe enviar un archivo de imagen, GIF o video');
        }
        const evento = await this.eventosService.updateTicketImagen(user, id, `/api/uploads/${file.filename}`);
        return { evento };
    }
    async remove(user, id) {
        const evento = await this.eventosService.remove(user, id);
        return { evento };
    }
};
exports.EventosController = EventosController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('estado')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "list", null);
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, create_evento_dto_1.CreateEventoDto]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "getById", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, update_evento_dto_1.UpdateEventoDto]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/publicar'),
    (0, common_1.HttpCode)(200),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "publicar", null);
__decorate([
    (0, common_1.Post)(':id/cancelar'),
    (0, common_1.HttpCode)(200),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "cancelar", null);
__decorate([
    (0, common_1.Post)(':id/imagen'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('imagen', {
        storage: (0, multer_1.diskStorage)({
            destination: path_1.default.join(process.cwd(), 'uploads'),
            filename: (_req, file, cb) => cb(null, randomMediaName(file)),
        }),
        limits: { fileSize: 50 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            const isAllowed = ALLOWED_MEDIA_MIMES.includes(file.mimetype) ||
                file.mimetype.startsWith('video/') ||
                file.mimetype.startsWith('image/');
            if (!isAllowed) {
                return cb(new common_1.BadRequestException('Solo se permiten imágenes (JPG, PNG, WEBP, GIF) o videos (MP4, WEBM, MOV)'), false);
            }
            cb(null, true);
        },
    })),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "updateImagen", null);
__decorate([
    (0, common_1.Post)(':id/ticket-imagen'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('imagen', {
        storage: (0, multer_1.diskStorage)({
            destination: path_1.default.join(process.cwd(), 'uploads'),
            filename: (_req, file, cb) => cb(null, randomMediaName(file)),
        }),
        limits: { fileSize: 50 * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            const isAllowed = ALLOWED_MEDIA_MIMES.includes(file.mimetype) ||
                file.mimetype.startsWith('video/') ||
                file.mimetype.startsWith('image/');
            if (!isAllowed) {
                return cb(new common_1.BadRequestException('Solo se permiten imágenes (JPG, PNG, WEBP, GIF) o videos (MP4, WEBM, MOV)'), false);
            }
            cb(null, true);
        },
    })),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String, Object]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "updateTicketImagen", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('admin', 'organizer'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, String]),
    __metadata("design:returntype", Promise)
], EventosController.prototype, "remove", null);
exports.EventosController = EventosController = __decorate([
    (0, common_1.Controller)('eventos'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [eventos_service_1.EventosService])
], EventosController);
//# sourceMappingURL=eventos.controller.js.map