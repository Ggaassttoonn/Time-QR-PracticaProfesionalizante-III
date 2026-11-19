"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = isAdmin;
exports.isOrganizer = isOrganizer;
exports.canManageEvent = canManageEvent;
exports.hasRole = hasRole;
function isAdmin(user) {
    return typeof user.esAdmin === 'function'
        ? user.esAdmin()
        : user.rol === 'admin';
}
function isOrganizer(user) {
    return typeof user.esOrganizador === 'function'
        ? user.esOrganizador()
        : user.rol === 'organizer';
}
function canManageEvent(user, organizadorId) {
    return typeof user.puedeGestionarEvento === 'function'
        ? user.puedeGestionarEvento(organizadorId)
        : isAdmin(user) || (isOrganizer(user) && user.id === organizadorId);
}
function hasRole(user, ...roles) {
    return typeof user.tieneRol === 'function'
        ? user.tieneRol(...roles)
        : roles.includes(user.rol);
}
//# sourceMappingURL=roles.helper.js.map