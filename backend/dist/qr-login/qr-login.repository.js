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
exports.QrLoginRepository = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const domain_types_1 = require("../common/domain.types");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
const entities_1 = require("../database/entities");
const raw_rows_1 = require("../database/raw-rows");
const TTL_MINUTES = 2;
let QrLoginRepository = class QrLoginRepository {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    async create() {
        const resultado = await this.repo
            .createQueryBuilder()
            .insert()
            .into(entities_1.SesionQrEntity)
            .values({
            token: () => 'gen_random_uuid()',
            expires_at: () => `NOW() + interval '${TTL_MINUTES} minutes'`,
        })
            .returning('*')
            .execute();
        return domain_types_1.SesionQr.fromRow((0, raw_rows_1.filaDevuelta)(resultado));
    }
    async findById(id) {
        const session = await this.repo.findOne({ where: { id } });
        if (!session)
            return null;
        if (session.status === 'pending' &&
            new Date() > new Date(session.expires_at)) {
            await this.repo.update({ id }, { status: 'expired' });
            return domain_types_1.SesionQr.fromRow({ ...session, status: 'expired' });
        }
        return domain_types_1.SesionQr.fromRow(session);
    }
    async approve(id, token, usuario_id) {
        if (!(0, uuid_helper_1.isUuid)(token))
            return null;
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.SesionQrEntity)
            .set({ status: 'approved', usuario_id })
            .where(`id = :id AND token = :token AND status = 'pending' AND expires_at > NOW()`, { id, token })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        return fila ? domain_types_1.SesionQr.fromRow(fila) : null;
    }
    async consumeApproved(id, token) {
        if (!(0, uuid_helper_1.isUuid)(token))
            return null;
        const resultado = await this.repo
            .createQueryBuilder()
            .update(entities_1.SesionQrEntity)
            .set({ status: 'expired' })
            .where(`id = :id AND token = :token AND status = 'approved'`, {
            id,
            token,
        })
            .returning('*')
            .execute();
        const fila = (0, raw_rows_1.primeraFila)(resultado);
        return fila ? domain_types_1.SesionQr.fromRow(fila) : null;
    }
};
exports.QrLoginRepository = QrLoginRepository;
exports.QrLoginRepository = QrLoginRepository = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.SesionQrEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], QrLoginRepository);
//# sourceMappingURL=qr-login.repository.js.map