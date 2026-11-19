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
exports.QrLoginController = void 0;
const common_1 = require("@nestjs/common");
const public_origin_helper_1 = require("../common/helpers/public-origin.helper");
const auth_service_1 = require("../auth/auth.service");
const qr_login_service_1 = require("./qr-login.service");
const QR_TOKEN_HEADER = 'x-qr-login-token';
const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 1000,
    path: '/',
};
const REFRESH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: auth_service_1.REFRESH_TOKEN_TTL_MS,
    path: '/',
};
const APPROVE_PAGE_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Time QR</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; background: #eef3f0; color: #22302b; }
    .card { background: #fff; border-radius: 20px; padding: 40px 36px; text-align: center; box-shadow: 0 18px 50px rgba(20, 40, 32, 0.12); max-width: 320px; }
    .dot { width: 14px; height: 14px; border-radius: 50%; background: #9aa8a1; display: inline-block; margin-bottom: 14px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; margin: 0; color: #6b7b74; }
  </style>
</head>
<body>
  <div class="card">
    <span class="dot" id="dot"></span>
    <h1 id="titulo">Confirmando sesion...</h1>
    <p id="detalle"></p>
  </div>
  <script>
    (function () {
      var token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
      history.replaceState(null, '', location.pathname);
      var dot = document.getElementById('dot');
      var titulo = document.getElementById('titulo');
      var detalle = document.getElementById('detalle');
      function mostrar(ok, t, d) {
        dot.style.background = ok ? '#2fbf71' : '#d64545';
        titulo.textContent = t;
        detalle.textContent = d;
      }
      if (!token) {
        mostrar(false, 'Codigo invalido o expirado', 'Volve a escanear el QR desde la computadora.');
        return;
      }
      fetch(location.pathname, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token })
      }).then(function (r) {
        if (r.ok) return mostrar(true, 'Sesion confirmada', 'Ya puedes iniciar sesion en la computadora.');
        if (r.status === 401) return mostrar(false, 'Inicia sesion en tu celular', 'Abri Time QR, inicia sesion y volve a escanear el codigo.');
        if (r.status === 409) return mostrar(false, 'Codigo invalido o expirado', 'Volve a escanear el QR desde la computadora.');
        mostrar(false, 'No se pudo confirmar', 'Intenta de nuevo.');
      }).catch(function () {
        mostrar(false, 'Sin conexion', 'Intenta de nuevo.');
      });
    })();
  </script>
</body>
</html>`;
function extractBearerOrCookie(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    const cookieToken = req
        .cookies?.token;
    return cookieToken ?? '';
}
let QrLoginController = class QrLoginController {
    qrLoginService;
    constructor(qrLoginService) {
        this.qrLoginService = qrLoginService;
    }
    async create(req) {
        const origin = (0, public_origin_helper_1.getPublicOrigin)(req);
        return this.qrLoginService.create(origin);
    }
    async getStatus(id, res, token) {
        const result = await this.qrLoginService.getStatus(id, token ?? '');
        if (result.status === 'approved' && result.token) {
            res.cookie('token', result.token, COOKIE_OPTIONS);
            if (result.refreshToken) {
                res.cookie('refresh_token', result.refreshToken, REFRESH_COOKIE_OPTIONS);
            }
        }
        return {
            id: result.id,
            status: result.status,
            expiresAt: result.expiresAt,
            user: result.user,
        };
    }
    async getQr(id, token, format, req, res) {
        const origin = (0, public_origin_helper_1.getPublicOrigin)(req);
        const qrToken = token ?? '';
        if (format === 'png') {
            const buffer = await this.qrLoginService.getQrBuffer(id, qrToken, origin);
            res.setHeader('Content-Type', 'image/png');
            res.end(buffer);
            return;
        }
        const data = await this.qrLoginService.getQr(id, qrToken, origin);
        if (format === 'svg') {
            res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
            res.send(data.svg);
            return;
        }
        return data;
    }
    approvePage(_id, res) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).send(APPROVE_PAGE_HTML);
    }
    async approvePost(id, body, req) {
        const token = body?.token ?? '';
        return this.qrLoginService.approveJson(id, token, extractBearerOrCookie(req));
    }
};
exports.QrLoginController = QrLoginController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], QrLoginController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __param(2, (0, common_1.Headers)(QR_TOKEN_HEADER)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String]),
    __metadata("design:returntype", Promise)
], QrLoginController.prototype, "getStatus", null);
__decorate([
    (0, common_1.Get)(':id/qr'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Headers)(QR_TOKEN_HEADER)),
    __param(2, (0, common_1.Query)('format')),
    __param(3, (0, common_1.Req)()),
    __param(4, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object, Object, Object]),
    __metadata("design:returntype", Promise)
], QrLoginController.prototype, "getQr", null);
__decorate([
    (0, common_1.Get)(':id/approve'),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], QrLoginController.prototype, "approvePage", null);
__decorate([
    (0, common_1.Post)(':id/approve'),
    (0, common_1.HttpCode)(200),
    __param(0, (0, common_1.Param)('id', new common_1.ParseUUIDPipe({ version: '4' }))),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], QrLoginController.prototype, "approvePost", null);
exports.QrLoginController = QrLoginController = __decorate([
    (0, common_1.Controller)('qr-login'),
    __metadata("design:paramtypes", [qr_login_service_1.QrLoginService])
], QrLoginController);
//# sourceMappingURL=qr-login.controller.js.map