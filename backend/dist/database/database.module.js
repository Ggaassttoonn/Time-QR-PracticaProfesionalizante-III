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
var DatabaseModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const pg_1 = require("pg");
const database_1 = require("../config/database");
const auto_migrate_1 = require("./auto-migrate");
const entities_1 = require("./entities");
let DatabaseModule = DatabaseModule_1 = class DatabaseModule {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    static register() {
        const useOrm = process.env.DATABASE_ORM !== 'false';
        const poolProvider = {
            provide: 'DATABASE_POOL',
            useFactory: (config) => (0, database_1.createPool)(config.getOrThrow('DATABASE_URL')),
            inject: [config_1.ConfigService],
        };
        return {
            module: DatabaseModule_1,
            imports: useOrm
                ? [
                    typeorm_1.TypeOrmModule.forRootAsync({
                        inject: [config_1.ConfigService],
                        useFactory: (config) => ({
                            type: 'postgres',
                            url: (0, database_1.resolveDatabaseUrl)(config.getOrThrow('DATABASE_URL')),
                            entities: entities_1.ALL_ENTITIES,
                            synchronize: false,
                            logging: false,
                        }),
                    }),
                    typeorm_1.TypeOrmModule.forFeature(entities_1.ALL_ENTITIES),
                ]
                : [],
            providers: [poolProvider],
            exports: useOrm ? ['DATABASE_POOL', typeorm_1.TypeOrmModule] : ['DATABASE_POOL'],
        };
    }
    async onModuleInit() {
        if (process.env.DATABASE_ORM === 'false') {
            return;
        }
        await (0, auto_migrate_1.runAutoMigrations)(this.pool);
    }
};
exports.DatabaseModule = DatabaseModule;
exports.DatabaseModule = DatabaseModule = DatabaseModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({}),
    __param(0, (0, common_1.Inject)('DATABASE_POOL')),
    __metadata("design:paramtypes", [pg_1.Pool])
], DatabaseModule);
//# sourceMappingURL=database.module.js.map