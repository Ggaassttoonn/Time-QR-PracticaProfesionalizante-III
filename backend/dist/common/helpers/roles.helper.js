"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = isAdmin;
exports.isOrganizer = isOrganizer;
exports.canManageEvent = canManageEvent;
exports.hasRole = hasRole;
function isAdmin(user) {
    return user.rol === 'admin';
}
function isOrganizer(user) {
    return user.rol === 'organizer';
}
function canManageEvent(user, organizadorId) {
    return isAdmin(user) || (isOrganizer(user) && user.id === organizadorId);
}
function hasRole(user, ...roles) {
    return roles.includes(user.rol);
}
//# sourceMappingURL=roles.helper.js.map