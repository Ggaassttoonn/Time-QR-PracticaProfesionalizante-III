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
exports.QrController = void 0;
const common_1 = require("@nestjs/common");
const qr_service_1 = require("./qr.service");
const scan_qr_dto_1 = require("./dto/scan-qr.dto");
const generate_qr_dto_1 = require("./dto/generate-qr.dto");
const entradas_service_1 = require("../entradas/entradas.service");
const estacionamientos_service_1 = require("../estacionamientos/estacionamientos.service");
const estacionamientos_repository_1 = require("../estacionamientos/estacionamientos.repository");
const catering_service_1 = require("../catering/catering.service");
const catering_repository_1 = require("../catering/catering.repository");
const eventos_repository_1 = require("../eventos/eventos.repository");
const qr_login_repository_1 = require("../qr-login/qr-login.repository");
const pagos_repository_1 = require("../pagos/pagos.repository");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
const roles_helper_1 = require("../common/helpers/roles.helper");
let QrController = class QrController {
    qrService;
    entradasService;
    estacionamientosService;
    estacionamientosRepository;
    cateringService;
    cateringRepository;
    eventosRepository;
    qrLoginRepository;
    pagosRepository;
    constructor(qrService, entradasService, estacionamientosService, estacionamientosRepository, cateringService, cateringRepository, eventosRepository, qrLoginRepository, pagosRepository) {
        this.qrService = qrService;
        this.entradasService = entradasService;
        this.estacionamientosService = estacionamientosService;
        this.estacionamientosRepository = estacionamientosRepository;
        this.cateringService = cateringService;
        this.cateringRepository = cateringRepository;
        this.eventosRepository = eventosRepository;
        this.qrLoginRepository = qrLoginRepository;
        this.pagosRepository = pagosRepository;
    }
    async resolverLoteDeLugar(eventoId) {
        if (!eventoId)
            return null;
        const lotes = await this.estacionamientosRepository.list({
            evento_id: eventoId,
        });
        return lotes[0] ?? null;
    }
    async generar(dto) {
        const options = {
            width: dto.width,
            margin: dto.margin,
            dark: dto.dark,
            light: dto.light,
        };
        const [qrDataUrl, svg] = await Promise.all([
            this.qrService.generateDataUrl(dto.text, options),
            this.qrService.generateSvg(dto.text, options),
        ]);
        return {
            text: dto.text.trim(),
            qrDataUrl,
            svg,
        };
    }
    async verificar(dto) {
        const parsed = this.qrService.parseQrCode(dto.code);
        if (parsed.type === 'entrada') {
            const entrada = await this.entradasService.findByToken(parsed.token);
            const vencida = new Date() > new Date(entrada.expires_at);
            const effectiveStatus = entrada.status === 'valida' && vencida ? 'expirada' : entrada.status;
            return {
                type: 'entrada',
                valid: effectiveStatus === 'valida',
                status: effectiveStatus,
                entrada: { ...entrada, status: effectiveStatus },
            };
        }
        if (parsed.type === 'estacionamiento') {
            const estacionamiento = await this.estacionamientosService.getById(parsed.id);
            const capacidad = Number(estacionamiento.capacidad);
            const ocupados = Number(estacionamiento.ocupados);
            const libres = Math.max(capacidad - ocupados, 0);
            return {
                type: 'estacionamiento',
                valid: estacionamiento.estado === 'disponible' && libres > 0,
                estacionamiento,
                libres,
            };
        }
        if (parsed.type === 'estacionamiento-lugar') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago ||
                pago.concepto !== 'estacionamiento' ||
                !pago.referencia_id?.startsWith('lugar-')) {
                throw new common_1.NotFoundException('Pago de lugar no encontrado');
            }
            const lote = await this.resolverLoteDeLugar(pago.evento_id);
            return {
                type: 'estacionamiento-lugar',
                valid: pago.estado === 'aprobado' && !pago.usado_at,
                usado: Boolean(pago.usado_at),
                lugar: pago.referencia_id.replace(/^lugar-/, ''),
                estacionamiento: lote,
            };
        }
        if (parsed.type === 'estacionamiento-consumo') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago ||
                pago.concepto !== 'estacionamiento' ||
                !pago.referencia_id ||
                pago.referencia_id.startsWith('lugar-')) {
                throw new common_1.NotFoundException('Pago de estacionamiento no encontrado');
            }
            const estacionamiento = await this.estacionamientosRepository.findById(pago.referencia_id);
            if (!estacionamiento) {
                throw new common_1.NotFoundException('Estacionamiento no encontrado');
            }
            const capacidad = Number(estacionamiento.capacidad);
            const ocupados = Number(estacionamiento.ocupados);
            const libres = Math.max(capacidad - ocupados, 0);
            return {
                type: 'estacionamiento-consumo',
                valid: pago.estado === 'aprobado' && !pago.usado_at,
                usado: Boolean(pago.usado_at),
                estacionamiento,
                libres,
            };
        }
        if (parsed.type === 'catering-consumo') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago || pago.concepto !== 'catering' || !pago.referencia_id) {
                throw new common_1.NotFoundException('Pago de catering no encontrado');
            }
            const catering = await this.cateringRepository.findById(pago.referencia_id);
            if (!catering) {
                throw new common_1.NotFoundException('Catering no encontrado');
            }
            const evento = await this.eventosRepository.findById(catering.evento_id);
            return {
                type: 'catering-consumo',
                valid: pago.estado === 'aprobado' && !pago.usado_at,
                usado: Boolean(pago.usado_at),
                catering,
                eventName: evento?.nombre ?? '',
            };
        }
        if (parsed.type === 'catering') {
            const catering = await this.cateringRepository.findById(parsed.id);
            if (!catering) {
                throw new common_1.NotFoundException('Catering no encontrado');
            }
            const evento = await this.eventosRepository.findById(catering.evento_id);
            const valid = Boolean(catering.activo && evento?.estado === 'publicado');
            return {
                type: 'catering',
                valid,
                catering,
                eventName: evento?.nombre ?? '',
            };
        }
        const session = await this.qrLoginRepository.findById(parsed.id);
        if (!session || session.token !== parsed.token) {
            throw new common_1.NotFoundException('Sesion no encontrada');
        }
        return {
            type: 'qr-login',
            valid: session.status === 'pending',
            id: session.id,
            status: session.status,
            expiresAt: session.expires_at.toISOString(),
        };
    }
    async escanear(user, dto) {
        const parsed = this.qrService.parseQrCode(dto.code);
        if (parsed.type === 'entrada') {
            const entrada = await this.entradasService.usar(user, parsed.token);
            return {
                type: 'entrada',
                valid: entrada.status === 'usada',
                status: entrada.status,
                entrada,
            };
        }
        if (parsed.type === 'estacionamiento') {
            const result = await this.estacionamientosService.validarQr(user, parsed.id, dto.accion ?? 'ingreso');
            return {
                type: 'estacionamiento',
                valid: true,
                ...result,
            };
        }
        if (parsed.type === 'estacionamiento-lugar') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago ||
                pago.concepto !== 'estacionamiento' ||
                !pago.referencia_id?.startsWith('lugar-')) {
                throw new common_1.NotFoundException('Pago de lugar no encontrado');
            }
            if (pago.estado !== 'aprobado') {
                throw new common_1.BadRequestException('Este lugar no tiene un pago aprobado');
            }
            if (pago.usado_at) {
                throw new common_1.ConflictException('Este lugar ya fue validado');
            }
            const lote = await this.resolverLoteDeLugar(pago.evento_id);
            let libres = null;
            if (lote) {
                try {
                    const resultado = await this.estacionamientosService.validarQr(user, lote.id, 'ingreso');
                    libres = resultado.libres;
                }
                catch {
                }
            }
            const actualizado = await this.pagosRepository.marcarUsado(pago.id);
            if (!actualizado) {
                throw new common_1.ConflictException('Este lugar ya fue validado');
            }
            return {
                type: 'estacionamiento-lugar',
                valid: true,
                lugar: pago.referencia_id.replace(/^lugar-/, ''),
                estacionamiento: lote,
                libres,
            };
        }
        if (parsed.type === 'estacionamiento-consumo') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago ||
                pago.concepto !== 'estacionamiento' ||
                !pago.referencia_id ||
                pago.referencia_id.startsWith('lugar-')) {
                throw new common_1.NotFoundException('Pago de estacionamiento no encontrado');
            }
            const estacionamiento = await this.estacionamientosRepository.findById(pago.referencia_id);
            if (!estacionamiento) {
                throw new common_1.NotFoundException('Estacionamiento no encontrado');
            }
            if (!estacionamiento.evento_id) {
                throw new common_1.NotFoundException('Evento no encontrado');
            }
            const evento = await this.eventosRepository.findById(estacionamiento.evento_id);
            if (!evento) {
                throw new common_1.NotFoundException('Evento no encontrado');
            }
            if (!(0, roles_helper_1.hasRole)(user, 'admin') &&
                !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
                throw new common_1.ForbiddenException('No autorizado');
            }
            if (pago.estado !== 'aprobado') {
                throw new common_1.BadRequestException('Este estacionamiento no tiene un pago aprobado');
            }
            if (pago.usado_at) {
                throw new common_1.ConflictException('Este QR ya fue validado');
            }
            const actualizado = await this.pagosRepository.marcarUsado(pago.id);
            if (!actualizado) {
                throw new common_1.ConflictException('Este QR ya fue validado');
            }
            const capacidad = Number(estacionamiento.capacidad);
            const ocupados = Number(estacionamiento.ocupados);
            return {
                type: 'estacionamiento-consumo',
                valid: true,
                estacionamiento,
                libres: Math.max(capacidad - ocupados, 0),
            };
        }
        if (parsed.type === 'catering-consumo') {
            const pago = await this.pagosRepository.findById(parsed.pagoId);
            if (!pago || pago.concepto !== 'catering' || !pago.referencia_id) {
                throw new common_1.NotFoundException('Pago de catering no encontrado');
            }
            const catering = await this.cateringRepository.findById(pago.referencia_id);
            if (!catering) {
                throw new common_1.NotFoundException('Catering no encontrado');
            }
            const evento = await this.eventosRepository.findById(catering.evento_id);
            if (!evento) {
                throw new common_1.NotFoundException('Evento no encontrado');
            }
            if (!(0, roles_helper_1.hasRole)(user, 'admin') &&
                !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
                throw new common_1.ForbiddenException('No autorizado');
            }
            if (pago.estado !== 'aprobado') {
                throw new common_1.BadRequestException('Este catering no tiene un pago aprobado');
            }
            if (pago.usado_at) {
                throw new common_1.ConflictException('Este QR ya fue validado');
            }
            const actualizado = await this.pagosRepository.marcarUsado(pago.id);
            if (!actualizado) {
                throw new common_1.ConflictException('Este QR ya fue validado');
            }
            return {
                type: 'catering-consumo',
                valid: true,
                catering,
                eventName: evento.nombre,
            };
        }
        if (parsed.type === 'catering') {
            const result = await this.cateringService.validarQr(user, parsed.id);
            return {
                type: 'catering',
                ...result,
            };
        }
        throw new common_1.BadRequestException('Las sesiones de login QR se aprueban en /api/qr-login/:id/approve');
    }
};
exports.QrController = QrController;
__decorate([
    (0, common_1.Post)('generar'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [generate_qr_dto_1.GenerateQrDto]),
    __metadata("design:returntype", Promise)
], QrController.prototype, "generar", null);
__decorate([
    (0, common_1.Post)('verificar'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [scan_qr_dto_1.ScanQrDto]),
    __metadata("design:returntype", Promise)
], QrController.prototype, "verificar", null);
__decorate([
    (0, common_1.Post)('escanear'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('admin', 'organizer', 'staff'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, scan_qr_dto_1.ScanQrDto]),
    __metadata("design:returntype", Promise)
], QrController.prototype, "escanear", null);
exports.QrController = QrController = __decorate([
    (0, common_1.Controller)('qr'),
    __metadata("design:paramtypes", [qr_service_1.QrService,
        entradas_service_1.EntradasService,
        estacionamientos_service_1.EstacionamientosService,
        estacionamientos_repository_1.EstacionamientosRepository,
        catering_service_1.CateringService,
        catering_repository_1.CateringRepository,
        eventos_repository_1.EventosRepository,
        qr_login_repository_1.QrLoginRepository,
        pagos_repository_1.PagosRepository])
], QrController);
//# sourceMappingURL=qr.controller.js.map