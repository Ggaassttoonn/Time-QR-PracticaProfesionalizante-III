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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_ENTITIES = exports.WebhookNotificacionEntity = exports.TokenRecuperacionEntity = exports.RefreshTokenEntity = exports.SesionQrEntity = exports.AccesoEntity = exports.EstacionamientoEntity = exports.CateringEntity = exports.PagoEntity = exports.EntradaEntity = exports.EventoEntity = exports.UsuarioEntity = void 0;
const usuario_entity_1 = require("./usuario.entity");
Object.defineProperty(exports, "UsuarioEntity", { enumerable: true, get: function () { return usuario_entity_1.UsuarioEntity; } });
const evento_entity_1 = require("./evento.entity");
Object.defineProperty(exports, "EventoEntity", { enumerable: true, get: function () { return evento_entity_1.EventoEntity; } });
const entrada_entity_1 = require("./entrada.entity");
Object.defineProperty(exports, "EntradaEntity", { enumerable: true, get: function () { return entrada_entity_1.EntradaEntity; } });
const pago_entity_1 = require("./pago.entity");
Object.defineProperty(exports, "PagoEntity", { enumerable: true, get: function () { return pago_entity_1.PagoEntity; } });
const catering_entity_1 = require("./catering.entity");
Object.defineProperty(exports, "CateringEntity", { enumerable: true, get: function () { return catering_entity_1.CateringEntity; } });
const estacionamiento_entity_1 = require("./estacionamiento.entity");
Object.defineProperty(exports, "EstacionamientoEntity", { enumerable: true, get: function () { return estacionamiento_entity_1.EstacionamientoEntity; } });
const acceso_entity_1 = require("./acceso.entity");
Object.defineProperty(exports, "AccesoEntity", { enumerable: true, get: function () { return acceso_entity_1.AccesoEntity; } });
const sesion_qr_entity_1 = require("./sesion-qr.entity");
Object.defineProperty(exports, "SesionQrEntity", { enumerable: true, get: function () { return sesion_qr_entity_1.SesionQrEntity; } });
const refresh_token_entity_1 = require("./refresh-token.entity");
Object.defineProperty(exports, "RefreshTokenEntity", { enumerable: true, get: function () { return refresh_token_entity_1.RefreshTokenEntity; } });
const tokens_recuperacion_entity_1 = require("./tokens-recuperacion.entity");
Object.defineProperty(exports, "TokenRecuperacionEntity", { enumerable: true, get: function () { return tokens_recuperacion_entity_1.TokenRecuperacionEntity; } });
const webhook_notificacion_entity_1 = require("./webhook-notificacion.entity");
Object.defineProperty(exports, "WebhookNotificacionEntity", { enumerable: true, get: function () { return webhook_notificacion_entity_1.WebhookNotificacionEntity; } });
__exportStar(require("./types"), exports);
exports.ALL_ENTITIES = [
    usuario_entity_1.UsuarioEntity,
    evento_entity_1.EventoEntity,
    entrada_entity_1.EntradaEntity,
    pago_entity_1.PagoEntity,
    catering_entity_1.CateringEntity,
    estacionamiento_entity_1.EstacionamientoEntity,
    acceso_entity_1.AccesoEntity,
    sesion_qr_entity_1.SesionQrEntity,
    refresh_token_entity_1.RefreshTokenEntity,
    tokens_recuperacion_entity_1.TokenRecuperacionEntity,
    webhook_notificacion_entity_1.WebhookNotificacionEntity,
];
//# sourceMappingURL=index.js.map