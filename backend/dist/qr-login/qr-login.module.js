"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QrLoginModule = void 0;
const common_1 = require("@nestjs/common");
const qr_login_service_1 = require("./qr-login.service");
const qr_login_controller_1 = require("./qr-login.controller");
const qr_login_repository_1 = require("./qr-login.repository");
const users_module_1 = require("../users/users.module");
const auth_module_1 = require("../auth/auth.module");
let QrLoginModule = class QrLoginModule {
};
exports.QrLoginModule = QrLoginModule;
exports.QrLoginModule = QrLoginModule = __decorate([
    (0, common_1.Module)({
        imports: [users_module_1.UsersModule, auth_module_1.AuthModule],
        providers: [qr_login_service_1.QrLoginService, qr_login_repository_1.QrLoginRepository],
        controllers: [qr_login_controller_1.QrLoginController],
        exports: [qr_login_service_1.QrLoginService, qr_login_repository_1.QrLoginRepository],
    })
], QrLoginModule);
//# sourceMappingURL=qr-login.module.js.map