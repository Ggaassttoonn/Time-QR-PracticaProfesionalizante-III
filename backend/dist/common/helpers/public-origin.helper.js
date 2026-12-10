"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicOrigin = getPublicOrigin;
exports.isLocalOrigin = isLocalOrigin;
exports.getRequestOrigin = getRequestOrigin;
exports.getOAuthOrigin = getOAuthOrigin;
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
const LOCAL_HOST_RE = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)(?::\d+)?$/i;
function isLocalOrigin(origin) {
    const host = origin.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    return LOCAL_HOST_RE.test(host);
}
function firstHeaderValue(value) {
    return (value ?? '').split(',')[0]?.trim() ?? '';
}
function getRequestOrigin(req) {
    if (!req)
        return '';
    const host = firstHeaderValue(req.get('x-forwarded-host')) ||
        firstHeaderValue(req.get('host')) ||
        'localhost';
    const protocol = firstHeaderValue(req.get('x-forwarded-proto')) || req.protocol || 'http';
    return `${protocol}://${host}`.replace(/\/+$/, '');
}
function getOAuthOrigin(req) {
    const requestOrigin = getRequestOrigin(req);
    const configured = (process.env.PUBLIC_BASE_URL ??
        process.env.FRONTEND_URL ??
        '')
        .trim()
        .replace(/\/+$/, '');
    if (!requestOrigin)
        return configured;
    if (isLocalOrigin(requestOrigin))
        return requestOrigin;
    return configured || requestOrigin;
}
//# sourceMappingURL=public-origin.helper.js.map