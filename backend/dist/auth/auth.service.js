"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = exports.REFRESH_TOKEN_TTL_MS = exports.RESET_TOKEN_TTL_MS = exports.VENTANA_RATE_LIMIT_MS = exports.MAX_INTENTOS_POR_MINUTO = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const bcrypt = __importStar(require("bcryptjs"));
const jwt = __importStar(require("jsonwebtoken"));
const node_crypto_1 = require("node:crypto");
const users_repository_1 = require("../users/users.repository");
const password_reset_repository_1 = require("./password-reset.repository");
const refresh_token_repository_1 = require("./refresh-token.repository");
const user_helper_1 = require("../common/helpers/user.helper");
exports.MAX_INTENTOS_POR_MINUTO = 5;
exports.VENTANA_RATE_LIMIT_MS = 60 * 1000;
exports.RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
exports.REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let AuthService = class AuthService {
    usersRepository;
    passwordResetRepository;
    configService;
    refreshTokenRepository;
    jwtSecret;
    jwtExpiresIn;
    fallosLogin = new Map();
    intentosRecupero = new Map();
    constructor(usersRepository, passwordResetRepository, configService, refreshTokenRepository) {
        this.usersRepository = usersRepository;
        this.passwordResetRepository = passwordResetRepository;
        this.configService = configService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtSecret = this.configService.getOrThrow('JWT_SECRET');
        this.jwtExpiresIn = this.configService.get('JWT_EXPIRES_IN', '15m');
    }
    hashRefreshToken(rawToken) {
        return (0, node_crypto_1.createHash)('sha256').update(rawToken).digest('hex');
    }
    async issueRefreshToken(usuarioId) {
        const rawToken = (0, node_crypto_1.randomBytes)(48).toString('hex');
        if (this.refreshTokenRepository) {
            const tokenHash = this.hashRefreshToken(rawToken);
            const expiresAt = new Date(Date.now() + exports.REFRESH_TOKEN_TTL_MS);
            await this.refreshTokenRepository.create(usuarioId, tokenHash, expiresAt);
        }
        return rawToken;
    }
    async hashPassword(password) {
        return bcrypt.hash(password, 10);
    }
    async comparePassword(password, hash) {
        return bcrypt.compare(password, hash);
    }
    signToken(user) {
        const options = {
            expiresIn: this.jwtExpiresIn,
        };
        return jwt.sign({ sub: user.id, email: user.email, rol: user.rol }, this.jwtSecret, options);
    }
    verifyToken(token) {
        return jwt.verify(token, this.jwtSecret);
    }
    exigirLimite(mapa, clave) {
        const ahora = Date.now();
        const registro = mapa.get(clave);
        if (!registro)
            return;
        if (ahora - registro.inicio > exports.VENTANA_RATE_LIMIT_MS) {
            mapa.delete(clave);
            return;
        }
        if (registro.count >= exports.MAX_INTENTOS_POR_MINUTO) {
            throw new common_1.HttpException('Demasiados intentos, intente nuevamente en un minuto', common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
    }
    registrarIntento(mapa, clave) {
        const ahora = Date.now();
        const registro = mapa.get(clave);
        if (!registro || ahora - registro.inicio > exports.VENTANA_RATE_LIMIT_MS) {
            mapa.set(clave, { count: 1, inicio: ahora });
            return;
        }
        registro.count += 1;
    }
    async login(email, password, ip = 'desconocida') {
        const clave = `${ip}|${email.toLowerCase()}`;
        this.exigirLimite(this.fallosLogin, clave);
        const user = await this.usersRepository.findByEmail(email);
        if (!user ||
            !(typeof user.estaActivo === 'function'
                ? user.estaActivo()
                : user.activo !== false) ||
            !(await this.comparePassword(password, user.password_hash))) {
            this.registrarIntento(this.fallosLogin, clave);
            throw new common_1.UnauthorizedException('Credenciales invalidas');
        }
        this.fallosLogin.delete(clave);
        const token = this.signToken(user);
        const refreshToken = await this.issueRefreshToken(user.id);
        return { token, refreshToken, user: (0, user_helper_1.toPublicUser)(user) };
    }
    async register(email, password, nombre) {
        const existing = await this.usersRepository.findByEmail(email);
        if (existing) {
            throw new common_1.ConflictException('El email ya esta registrado');
        }
        const user = await this.usersRepository.create(email, await this.hashPassword(password), nombre || email.split('@')[0], 'participant');
        const token = this.signToken(user);
        const refreshToken = await this.issueRefreshToken(user.id);
        return { token, refreshToken, user: (0, user_helper_1.toPublicUser)(user) };
    }
    async refresh(rawRefreshToken) {
        const trimmed = rawRefreshToken?.trim();
        if (!trimmed || !this.refreshTokenRepository) {
            throw new common_1.UnauthorizedException('Refresh token invalido o expirado');
        }
        const tokenHash = this.hashRefreshToken(trimmed);
        const registro = await this.refreshTokenRepository.findByHash(tokenHash);
        if (!registro ||
            registro.revocado ||
            new Date(registro.expires_at).getTime() <= Date.now()) {
            throw new common_1.UnauthorizedException('Refresh token invalido o expirado');
        }
        const user = await this.usersRepository.findById(registro.usuario_id);
        if (!user ||
            !(typeof user.estaActivo === 'function'
                ? user.estaActivo()
                : user.activo !== false)) {
            await this.refreshTokenRepository.revokeByHash(tokenHash);
            throw new common_1.UnauthorizedException('Refresh token invalido o expirado');
        }
        await this.refreshTokenRepository.revokeByHash(tokenHash);
        const token = this.signToken(user);
        const refreshToken = await this.issueRefreshToken(user.id);
        return { token, refreshToken, user: (0, user_helper_1.toPublicUser)(user) };
    }
    async logout(rawRefreshToken, userId) {
        if (this.refreshTokenRepository) {
            const trimmed = rawRefreshToken?.trim();
            if (trimmed) {
                await this.refreshTokenRepository.revokeByHash(this.hashRefreshToken(trimmed));
            }
            if (userId) {
                await this.refreshTokenRepository.revokeAllForUser(userId);
            }
        }
        return { ok: true };
    }
    async forgotPassword(email, ip = 'desconocida') {
        const clave = `forgot|${ip}`;
        this.exigirLimite(this.intentosRecupero, clave);
        this.registrarIntento(this.intentosRecupero, clave);
        const user = await this.usersRepository.findByEmail(email);
        if (user && user.activo !== false) {
            await this.passwordResetRepository.invalidateForUser(user.id);
            const token = (0, node_crypto_1.randomBytes)(32).toString('hex');
            await this.passwordResetRepository.create(user.id, token, new Date(Date.now() + exports.RESET_TOKEN_TTL_MS));
        }
        return { ok: true };
    }
    async resetPassword(token, password, ip = 'desconocida') {
        const clave = `reset|${ip}`;
        this.exigirLimite(this.intentosRecupero, clave);
        const registro = await this.passwordResetRepository.findByToken(token);
        if (!registro ||
            registro.usado ||
            new Date(registro.expires_at).getTime() <= Date.now()) {
            this.registrarIntento(this.intentosRecupero, clave);
            throw new common_1.BadRequestException('Token invalido o expirado');
        }
        const user = await this.usersRepository.findById(registro.usuario_id);
        if (!user || user.activo === false) {
            this.registrarIntento(this.intentosRecupero, clave);
            throw new common_1.BadRequestException('Token invalido o expirado');
        }
        await this.usersRepository.updatePassword(user.id, await this.hashPassword(password));
        await this.passwordResetRepository.markUsed(token);
        if (this.refreshTokenRepository) {
            await this.refreshTokenRepository.revokeAllForUser(user.id);
        }
        this.intentosRecupero.delete(clave);
        return { ok: true };
    }
    getGoogleConfig() {
        const clientId = (this.configService.get('GOOGLE_CLIENT_ID') ||
            this.configService.get('VITE_GOOGLE_CLIENT_ID') ||
            '').trim();
        const clientSecret = (this.configService.get('GOOGLE_CLIENT_SECRET') || '').trim();
        return {
            enabled: Boolean(clientId),
            clientId: clientId || null,
            redirectEnabled: Boolean(clientId && clientSecret),
        };
    }
    buildGoogleAuthUrl(redirectUri) {
        const { clientId } = this.getGoogleConfig();
        if (!clientId) {
            throw new common_1.BadRequestException('Inicio de sesion con Google no configurado (falta GOOGLE_CLIENT_ID)');
        }
        const params = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: 'openid email profile',
            access_type: 'online',
            prompt: 'select_account',
        });
        return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }
    async loginWithGoogleCode(code, redirectUri) {
        const { clientId } = this.getGoogleConfig();
        const clientSecret = (this.configService.get('GOOGLE_CLIENT_SECRET') || '').trim();
        if (!clientId || !clientSecret) {
            throw new common_1.BadRequestException('Falta configurar GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET en el servidor');
        }
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }).toString(),
        });
        if (!tokenRes.ok) {
            throw new common_1.UnauthorizedException('No se pudo validar el codigo de autorizacion con Google');
        }
        const tokenData = (await tokenRes.json());
        return this.loginWithGoogleToken({
            credential: tokenData.id_token,
            accessToken: tokenData.access_token,
        });
    }
    async loginWithGoogleToken(params) {
        const credential = params.credential?.trim();
        const accessToken = params.accessToken?.trim();
        if (!credential && !accessToken) {
            throw new common_1.BadRequestException('Se requiere credential o accessToken de Google');
        }
        const { clientId } = this.getGoogleConfig();
        let email = '';
        let name = '';
        if (credential) {
            const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
            if (!res.ok) {
                throw new common_1.UnauthorizedException('Token de Google invalido o expirado');
            }
            const payload = (await res.json());
            if (clientId && payload.aud !== clientId) {
                throw new common_1.UnauthorizedException('El token de Google no corresponde a esta aplicacion');
            }
            if (!payload.email ||
                (payload.email_verified !== true && payload.email_verified !== 'true')) {
                throw new common_1.UnauthorizedException('La cuenta de Google no tiene un email verificado');
            }
            email = payload.email.trim().toLowerCase();
            name = (payload.name || payload.given_name || '').trim();
        }
        else if (accessToken) {
            if (clientId) {
                const tokenInfoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
                if (!tokenInfoRes.ok) {
                    throw new common_1.UnauthorizedException('Access token de Google invalido o expirado');
                }
                const tokenInfo = (await tokenInfoRes.json());
                if (tokenInfo.aud &&
                    tokenInfo.aud !== clientId &&
                    tokenInfo.azp !== clientId) {
                    throw new common_1.UnauthorizedException('El token de Google no corresponde a esta aplicacion');
                }
            }
            const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!userInfoRes.ok) {
                throw new common_1.UnauthorizedException('No se pudo obtener el perfil de Google');
            }
            const profile = (await userInfoRes.json());
            if (!profile.email ||
                (profile.email_verified !== true && profile.email_verified !== 'true')) {
                throw new common_1.UnauthorizedException('La cuenta de Google no tiene un email verificado');
            }
            email = profile.email.trim().toLowerCase();
            name = (profile.name || profile.given_name || '').trim();
        }
        return this.loginOrCreateGoogleUser({ email, name });
    }
    async loginOrCreateGoogleUser(profile) {
        const email = profile.email.trim().toLowerCase();
        const existing = this.usersRepository.findByEmailIncludingInactive
            ? await this.usersRepository.findByEmailIncludingInactive(email)
            : await this.usersRepository.findByEmail(email);
        if (existing) {
            if (existing.activo === false) {
                throw new common_1.UnauthorizedException('La cuenta se encuentra desactivada');
            }
            const token = this.signToken(existing);
            const refreshToken = await this.issueRefreshToken(existing.id);
            return { token, refreshToken, user: (0, user_helper_1.toPublicUser)(existing) };
        }
        const randomPasswordHash = await this.hashPassword((0, node_crypto_1.randomBytes)(32).toString('hex'));
        const displayName = profile.name?.trim() || email.split('@')[0];
        const created = await this.usersRepository.create(email, randomPasswordHash, displayName, 'participant');
        const token = this.signToken(created);
        const refreshToken = await this.issueRefreshToken(created.id);
        return { token, refreshToken, user: (0, user_helper_1.toPublicUser)(created) };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(3, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [users_repository_1.UsersRepository,
        password_reset_repository_1.PasswordResetRepository,
        config_1.ConfigService,
        refresh_token_repository_1.RefreshTokenRepository])
], AuthService);
//# sourceMappingURL=auth.service.js.map