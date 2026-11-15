"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toPublicUser = toPublicUser;
function toPublicUser(user) {
    return {
        id: user.id,
        email: user.email,
        name: user.nombre,
        rol: user.rol,
    };
}
//# sourceMappingURL=user.helper.js.map