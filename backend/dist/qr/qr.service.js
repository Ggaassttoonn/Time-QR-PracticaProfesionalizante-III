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
Object.defineProperty(exports, "__esModule", { value: true });
exports.QrService = void 0;
const common_1 = require("@nestjs/common");
const QRCode = __importStar(require("qrcode"));
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DEFAULT_WIDTH = 340;
const DEFAULT_MARGIN = 1;
const DEFAULT_DARK = '#1f4638';
const DEFAULT_LIGHT = '#ffffff';
let QrService = class QrService {
    buildOptions(options = {}) {
        return {
            width: options.width ?? DEFAULT_WIDTH,
            margin: options.margin ?? DEFAULT_MARGIN,
            errorCorrectionLevel: options.errorCorrectionLevel ?? 'M',
            color: {
                dark: options.dark ?? DEFAULT_DARK,
                light: options.light ?? DEFAULT_LIGHT,
            },
        };
    }
    async generateDataUrl(text, options) {
        const clean = (text ?? '').trim();
        if (!clean) {
            throw new common_1.BadRequestException('El contenido del QR no puede estar vacio');
        }
        return await QRCode.toDataURL(clean, this.buildOptions(options));
    }
    async generatePngBuffer(text, options) {
        const clean = (text ?? '').trim();
        if (!clean) {
            throw new common_1.BadRequestException('El contenido del QR no puede estar vacio');
        }
        return await QRCode.toBuffer(clean, {
            ...this.buildOptions(options),
            type: 'png',
        });
    }
    async generateSvg(text, options) {
        const clean = (text ?? '').trim();
        if (!clean) {
            throw new common_1.BadRequestException('El contenido del QR no puede estar vacio');
        }
        return await QRCode.toString(clean, {
            ...this.buildOptions(options),
            type: 'svg',
        });
    }
    buildEntradaUrl(origin, token) {
        return `${origin.replace(/\/$/, '')}/entrada/${token}`;
    }
    buildEstacionamientoUrl(origin, id) {
        return `${origin.replace(/\/$/, '')}/estacionamientos/${id}`;
    }
    buildEstacionamientoLugarUrl(origin, pagoId) {
        return `${origin.replace(/\/$/, '')}/estacionamientos/lugares/${pagoId}`;
    }
    buildCateringUrl(origin, id) {
        return `${origin.replace(/\/$/, '')}/catering/${id}`;
    }
    buildCateringConsumoUrl(origin, pagoId) {
        return `${origin.replace(/\/$/, '')}/catering/pagos/${pagoId}`;
    }
    buildEstacionamientoConsumoUrl(origin, pagoId) {
        return `${origin.replace(/\/$/, '')}/estacionamientos/pagos/${pagoId}`;
    }
    parseQrCode(raw) {
        const clean = (raw ?? '').trim();
        if (!clean) {
            throw new common_1.BadRequestException('Formato de codigo QR invalido');
        }
        if (UUID_V4_REGEX.test(clean)) {
            return { type: 'entrada', token: clean.toLowerCase() };
        }
        const prefixMatch = clean.match(/^(entrada|estacionamiento|catering):([0-9a-f-]{36})$/i);
        if (prefixMatch && UUID_V4_REGEX.test(prefixMatch[2])) {
            const kind = prefixMatch[1].toLowerCase();
            const uuid = prefixMatch[2].toLowerCase();
            if (kind === 'entrada') {
                return { type: 'entrada', token: uuid };
            }
            if (kind === 'estacionamiento') {
                return { type: 'estacionamiento', id: uuid };
            }
            return { type: 'catering', id: uuid };
        }
        const qrLoginPathMatch = clean.match(/\/qr-login\/([0-9a-f-]{36})\/approve/i);
        if (qrLoginPathMatch && UUID_V4_REGEX.test(qrLoginPathMatch[1])) {
            const tokenMatch = clean.match(/[?#&]token=([0-9a-f-]{36})/i);
            if (tokenMatch && UUID_V4_REGEX.test(tokenMatch[1])) {
                return {
                    type: 'qr-login',
                    id: qrLoginPathMatch[1].toLowerCase(),
                    token: tokenMatch[1].toLowerCase(),
                };
            }
        }
        const entradaUrlMatch = clean.match(/\/entrada\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (entradaUrlMatch && UUID_V4_REGEX.test(entradaUrlMatch[1])) {
            return { type: 'entrada', token: entradaUrlMatch[1].toLowerCase() };
        }
        const estLugarUrlMatch = clean.match(/\/estacionamientos\/lugares\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (estLugarUrlMatch && UUID_V4_REGEX.test(estLugarUrlMatch[1])) {
            return {
                type: 'estacionamiento-lugar',
                pagoId: estLugarUrlMatch[1].toLowerCase(),
            };
        }
        const estConsumoUrlMatch = clean.match(/\/estacionamientos\/pagos\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (estConsumoUrlMatch && UUID_V4_REGEX.test(estConsumoUrlMatch[1])) {
            return {
                type: 'estacionamiento-consumo',
                pagoId: estConsumoUrlMatch[1].toLowerCase(),
            };
        }
        const estUrlMatch = clean.match(/\/estacionamientos?\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (estUrlMatch && UUID_V4_REGEX.test(estUrlMatch[1])) {
            return { type: 'estacionamiento', id: estUrlMatch[1].toLowerCase() };
        }
        const catConsumoUrlMatch = clean.match(/\/catering\/pagos\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (catConsumoUrlMatch && UUID_V4_REGEX.test(catConsumoUrlMatch[1])) {
            return {
                type: 'catering-consumo',
                pagoId: catConsumoUrlMatch[1].toLowerCase(),
            };
        }
        const catUrlMatch = clean.match(/\/catering\/([0-9a-f-]{36})(?:\/|\?|$)/i);
        if (catUrlMatch && UUID_V4_REGEX.test(catUrlMatch[1])) {
            return { type: 'catering', id: catUrlMatch[1].toLowerCase() };
        }
        throw new common_1.BadRequestException('Formato de codigo QR invalido');
    }
};
exports.QrService = QrService;
exports.QrService = QrService = __decorate([
    (0, common_1.Injectable)()
], QrService);
//# sourceMappingURL=qr.service.js.map