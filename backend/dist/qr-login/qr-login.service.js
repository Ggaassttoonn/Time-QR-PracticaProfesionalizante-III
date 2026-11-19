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
exports.QrLoginService = void 0;
const common_1 = require("@nestjs/common");
const qr_login_repository_1 = require("./qr-login.repository");
const users_repository_1 = require("../users/users.repository");
const auth_service_1 = require("../auth/auth.service");
const qr_service_1 = require("../qr/qr.service");
let QrLoginService = class QrLoginService {
    qrLoginRepository;
    usersRepository;
    authService;
    qrService;
    constructor(qrLoginRepository, usersRepository, authService, qrService = new qr_service_1.QrService()) {
        this.qrLoginRepository = qrLoginRepository;
        this.usersRepository = usersRepository;
        this.authService = authService;
        this.qrService = qrService;
    }
    approveUrl(origin, id, token) {
        return `${origin}/api/qr-login/${id}/approve#token=${token}`;
    }
    async create(origin) {
        const session = await this.qrLoginRepository.create();
        return {
            id: session.id,
            status: session.status,
            expiresAt: session.expires_at.toISOString(),
            approveUrl: this.approveUrl(origin, session.id, session.token),
        };
    }
    async getStatus(id, token) {
        const session = await this.qrLoginRepository.findById(id);
        if (!session || !token || session.token !== token) {
            throw new common_1.NotFoundException('Sesion no encontrada');
        }
        if (session.status === 'approved') {
            const consumida = await this.qrLoginRepository.consumeApproved(id, token);
            if (!consumida) {
                return {
                    id: session.id,
                    status: 'expired',
                    expiresAt: session.expires_at.toISOString(),
                    user: null,
                    token: null,
                };
            }
            const user = consumida.usuario_id
                ? await this.usersRepository.findById(consumida.usuario_id)
                : null;
            const publicUser = user
                ? { id: user.id, email: user.email, name: user.nombre, rol: user.rol }
                : null;
            const refreshToken = user && typeof this.authService.issueRefreshToken === 'function'
                ? await this.authService.issueRefreshToken(user.id)
                : null;
            return {
                id: session.id,
                status: 'approved',
                expiresAt: session.expires_at.toISOString(),
                user: publicUser,
                token: user ? this.authService.signToken(user) : null,
                refreshToken,
            };
        }
        return {
            id: session.id,
            status: session.status,
            expiresAt: session.expires_at.toISOString(),
            user: null,
            token: null,
        };
    }
    async approve(id, token, authToken) {
        if (!authToken) {
            throw new common_1.UnauthorizedException('Se requiere autenticacion movil');
        }
        let payload;
        try {
            payload = this.authService.verifyToken(authToken);
        }
        catch {
            throw new common_1.UnauthorizedException('Token de autenticacion invalido');
        }
        const user = await this.usersRepository.findById(payload.sub);
        if (!user) {
            throw new common_1.NotFoundException('Usuario no encontrado');
        }
        return this.qrLoginRepository.approve(id, token, user.id);
    }
    async approveJson(id, token, authToken) {
        const session = await this.approve(id, token, authToken);
        if (!session) {
            throw new common_1.ConflictException('Codigo invalido o expirado');
        }
        return {
            ok: true,
            id: session.id,
            status: session.status,
            expiresAt: session.expires_at.toISOString(),
        };
    }
    async getQr(id, token, origin) {
        const session = await this.qrLoginRepository.findById(id);
        if (!session || !token || session.token !== token) {
            throw new common_1.NotFoundException('Sesion no encontrada');
        }
        const approveUrl = this.approveUrl(origin, session.id, session.token);
        const [qrDataUrl, svg] = await Promise.all([
            this.qrService.generateDataUrl(approveUrl),
            this.qrService.generateSvg(approveUrl),
        ]);
        return {
            id: session.id,
            status: session.status,
            expiresAt: session.expires_at.toISOString(),
            approveUrl,
            qrDataUrl,
            svg,
        };
    }
    async getQrBuffer(id, token, origin) {
        const session = await this.qrLoginRepository.findById(id);
        if (!session || !token || session.token !== token) {
            throw new common_1.NotFoundException('Sesion no encontrada');
        }
        const approveUrl = this.approveUrl(origin, session.id, session.token);
        return this.qrService.generatePngBuffer(approveUrl);
    }
};
exports.QrLoginService = QrLoginService;
exports.QrLoginService = QrLoginService = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [qr_login_repository_1.QrLoginRepository,
        users_repository_1.UsersRepository,
        auth_service_1.AuthService,
        qr_service_1.QrService])
], QrLoginService);
//# sourceMappingURL=qr-login.service.js.map