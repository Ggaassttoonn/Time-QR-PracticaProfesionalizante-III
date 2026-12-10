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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const cookie_helper_1 = require("../common/helpers/cookie.helper");
const auth_service_1 = require("./auth.service");
const login_dto_1 = require("./dto/login.dto");
const register_dto_1 = require("./dto/register.dto");
const forgot_password_dto_1 = require("./dto/forgot-password.dto");
const reset_password_dto_1 = require("./dto/reset-password.dto");
const google_login_dto_1 = require("./dto/google-login.dto");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const domain_types_1 = require("../common/domain.types");
const user_helper_1 = require("../common/helpers/user.helper");
const public_origin_helper_1 = require("../common/helpers/public-origin.helper");
function extractRefreshToken(req, bodyToken) {
    if (typeof bodyToken === 'string' && bodyToken.trim()) {
        return bodyToken.trim();
    }
    const cookies = req
        .cookies;
    const cookieVal = cookies?.refresh_token;
    return typeof cookieVal === 'string' ? cookieVal.trim() : '';
}
let AuthController = class AuthController {
    authService;
    constructor(authService) {
        this.authService = authService;
    }
    async login(dto, res, ip) {
        const { token, refreshToken, user } = await this.authService.login(dto.email.trim().toLowerCase(), dto.password, ip);
        res.cookie('token', token, (0, cookie_helper_1.opcionesCookieSesion)(res, 60 * 60 * 1000));
        res.cookie('refresh_token', refreshToken, (0, cookie_helper_1.opcionesCookieSesion)(res, auth_service_1.REFRESH_TOKEN_TTL_MS));
        return { user };
    }
    async register(dto, res) {
        const { token, refreshToken, user } = await this.authService.register(dto.email.trim().toLowerCase(), dto.password, dto.nombre?.trim());
        res.cookie('token', token, (0, cookie_helper_1.opcionesCookieSesion)(res, 60 * 60 * 1000));
        res.cookie('refresh_token', refreshToken, (0, cookie_helper_1.opcionesCookieSesion)(res, auth_service_1.REFRESH_TOKEN_TTL_MS));
        res.status(201);
        return { user };
    }
    async refresh(bodyRefreshToken, req, res) {
        const rawRefreshToken = extractRefreshToken(req, bodyRefreshToken);
        const { token, refreshToken, user } = await this.authService.refresh(rawRefreshToken);
        res.cookie('token', token, (0, cookie_helper_1.opcionesCookieSesion)(res, 60 * 60 * 1000));
        res.cookie('refresh_token', refreshToken, (0, cookie_helper_1.opcionesCookieSesion)(res, auth_service_1.REFRESH_TOKEN_TTL_MS));
        return { user };
    }
    me(user) {
        return { user: (0, user_helper_1.toPublicUser)(user) };
    }
    async logout(user, bodyRefreshToken, req, res) {
        const rawRefreshToken = extractRefreshToken(req, bodyRefreshToken);
        await this.authService.logout(rawRefreshToken, user?.id);
        res.clearCookie('token', { path: '/' });
        res.clearCookie('refresh_token', { path: '/' });
        return { ok: true };
    }
    async forgotPassword(dto, ip) {
        return this.authService.forgotPassword(dto.email.trim().toLowerCase(), ip);
    }
    async resetPassword(dto, ip) {
        return this.authService.resetPassword(dto.token, dto.password, ip);
    }
    googleConfig() {
        return this.authService.getGoogleConfig();
    }
    async loginWithGoogle(dto, res) {
        const { token, refreshToken, user } = await this.authService.loginWithGoogleToken({
            credential: dto.credential,
            accessToken: dto.accessToken,
        });
        res.cookie('token', token, (0, cookie_helper_1.opcionesCookieSesion)(res, 60 * 60 * 1000));
        res.cookie('refresh_token', refreshToken, (0, cookie_helper_1.opcionesCookieSesion)(res, auth_service_1.REFRESH_TOKEN_TTL_MS));
        return { user };
    }
    googleRedirect(req, res) {
        const origin = (0, public_origin_helper_1.getOAuthOrigin)(req);
        if (origin && !(0, public_origin_helper_1.isLocalOrigin)(origin) && !origin.startsWith('https://')) {
            const msg = 'Google requiere HTTPS fuera de localhost. Configura PUBLIC_BASE_URL/FRONTEND_URL con la URL publica HTTPS de la app.';
            const back = (0, public_origin_helper_1.getRequestOrigin)(req) || origin;
            res.redirect(`${back}/?google_error=${encodeURIComponent(msg)}`);
            return;
        }
        const redirectUri = (process.env.GOOGLE_CALLBACK_URL || '').trim() ||
            `${origin}/api/auth/google/callback`;
        try {
            const url = this.authService.buildGoogleAuthUrl(redirectUri);
            res.redirect(url);
        }
        catch (err) {
            const msg = err instanceof Error
                ? err.message
                : 'Inicio de sesion con Google no disponible';
            res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
        }
    }
    async googleCallback(code, googleError, req, res) {
        const origin = (0, public_origin_helper_1.getOAuthOrigin)(req);
        const redirectUri = (process.env.GOOGLE_CALLBACK_URL || '').trim() ||
            `${origin}/api/auth/google/callback`;
        if (googleError || !code) {
            const msg = googleError === 'access_denied'
                ? 'Inicio de sesion con Google cancelado'
                : 'No se recibio autorizacion de Google';
            res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
            return;
        }
        try {
            const { token, refreshToken } = await this.authService.loginWithGoogleCode(code, redirectUri);
            res.cookie('token', token, (0, cookie_helper_1.opcionesCookieSesion)(res, 60 * 60 * 1000));
            res.cookie('refresh_token', refreshToken, (0, cookie_helper_1.opcionesCookieSesion)(res, auth_service_1.REFRESH_TOKEN_TTL_MS));
            res.redirect(`${origin || ''}/dashboard`);
        }
        catch (err) {
            const msg = err instanceof Error
                ? err.message
                : 'Error al iniciar sesion con Google';
            res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
        }
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Post)('login'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __param(2, (0, common_1.Ip)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.Post)('register'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_dto_1.RegisterDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "register", null);
__decorate([
    (0, common_1.Post)('refresh'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)('refreshToken')),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "refresh", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
__decorate([
    (0, common_1.Post)('logout'),
    (0, common_1.HttpCode)(200),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)('refreshToken')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [domain_types_1.Usuario, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
__decorate([
    (0, common_1.Post)('forgot-password'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Ip)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [forgot_password_dto_1.ForgotPasswordDto, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "forgotPassword", null);
__decorate([
    (0, common_1.Post)('reset-password'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Ip)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [reset_password_dto_1.ResetPasswordDto, String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "resetPassword", null);
__decorate([
    (0, common_1.Get)('google/config'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "googleConfig", null);
__decorate([
    (0, common_1.Post)('google'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [google_login_dto_1.GoogleLoginDto, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "loginWithGoogle", null);
__decorate([
    (0, common_1.Get)('google'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "googleRedirect", null);
__decorate([
    (0, common_1.Get)('google/callback'),
    __param(0, (0, common_1.Query)('code')),
    __param(1, (0, common_1.Query)('error')),
    __param(2, (0, common_1.Req)()),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "googleCallback", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map