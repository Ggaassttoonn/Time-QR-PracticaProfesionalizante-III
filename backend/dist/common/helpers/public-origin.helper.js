"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicOrigin = getPublicOrigin;
function getPublicOrigin(req) {
    const configured = (process.env.PUBLIC_BASE_URL ??
        process.env.FRONTEND_URL ??
        '').trim();
    if (configured) {
        return configured.replace(/\/+$/, '');
    }
    if (!req)
        return '';
    const host = req.get('host') ?? 'localhost';
    return `${req.protocol}://${host}`;
}
//# sourceMappingURL=public-origin.helper.js.map