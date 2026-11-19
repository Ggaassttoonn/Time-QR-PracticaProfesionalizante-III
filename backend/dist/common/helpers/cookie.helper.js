"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.opcionesCookieSesion = opcionesCookieSesion;
function opcionesCookieSesion(res, maxAgeMs) {
    const seguro = process.env.NODE_ENV === 'production' && res.req?.secure === true;
    return {
        httpOnly: true,
        secure: seguro,
        sameSite: 'lax',
        maxAge: maxAgeMs,
        path: '/',
    };
}
//# sourceMappingURL=cookie.helper.js.map