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
Object.defineProperty(exports, "__esModule", { value: true });
exports.BilleteraService = void 0;
const common_1 = require("@nestjs/common");
const pagos_repository_1 = require("../pagos/pagos.repository");
const entradas_repository_1 = require("../entradas/entradas.repository");
const entradas_service_1 = require("../entradas/entradas.service");
const catering_repository_1 = require("../catering/catering.repository");
const estacionamientos_repository_1 = require("../estacionamientos/estacionamientos.repository");
const qr_service_1 = require("../qr/qr.service");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
let BilleteraService = class BilleteraService {
    pagosRepository;
    entradasRepository;
    entradasService;
    cateringRepository;
    estacionamientosRepository;
    qrService;
    constructor(pagosRepository, entradasRepository, entradasService, cateringRepository, estacionamientosRepository, qrService) {
        this.pagosRepository = pagosRepository;
        this.entradasRepository = entradasRepository;
        this.entradasService = entradasService;
        this.cateringRepository = cateringRepository;
        this.estacionamientosRepository = estacionamientosRepository;
        this.qrService = qrService;
    }
    async obtener(user, origin) {
        const pagos = await this.pagosRepository.listAprobadosByUsuario(user.id);
        const entradas = [];
        const catering = [];
        const estacionamiento = [];
        const entradasIncluidas = new Set();
        for (const pago of pagos) {
            const monto = Number(pago.monto);
            if (pago.concepto === 'evento' && pago.entrada_id) {
                const entrada = await this.entradasRepository.findById(pago.entrada_id);
                if (!entrada || entrada.status === 'cancelada' || entrada.status === 'usada' || entrada.status === 'expirada')
                    continue;
                const data = await this.entradasService.generarQr(entrada.token, origin);
                entradasIncluidas.add(entrada.id);
                entradas.push({
                    pagoId: pago.id,
                    referenciaId: entrada.id,
                    eventoId: entrada.evento_id,
                    token: entrada.token,
                    nombre: data.eventName || 'Entrada',
                    monto,
                    fecha: pago.created_at,
                    status: entrada.status,
                    url: data.url,
                    qrDataUrl: data.qrDataUrl,
                });
                continue;
            }
            if (pago.concepto === 'catering' && pago.referencia_id) {
                if (!(0, uuid_helper_1.isUuid)(pago.referencia_id))
                    continue;
                if (pago.usado_at)
                    continue;
                const item = await this.cateringRepository.findById(pago.referencia_id);
                if (!item)
                    continue;
                const url = this.qrService.buildCateringConsumoUrl(origin, pago.id);
                const qrDataUrl = await this.qrService.generateDataUrl(url);
                catering.push({
                    pagoId: pago.id,
                    referenciaId: item.id,
                    nombre: item.nombre,
                    categoria: item.categoria,
                    monto,
                    fecha: pago.created_at,
                    url,
                    qrDataUrl,
                });
                continue;
            }
            if (pago.concepto === 'estacionamiento' && pago.referencia_id) {
                if ((0, uuid_helper_1.isUuid)(pago.referencia_id)) {
                    if (pago.usado_at)
                        continue;
                    const item = await this.estacionamientosRepository.findById(pago.referencia_id);
                    if (!item)
                        continue;
                    const url = this.qrService.buildEstacionamientoConsumoUrl(origin, pago.id);
                    const qrDataUrl = await this.qrService.generateDataUrl(url);
                    estacionamiento.push({
                        pagoId: pago.id,
                        referenciaId: item.id,
                        nombre: item.nombre,
                        lugar: item.lugar,
                        monto,
                        fecha: pago.created_at,
                        url,
                        qrDataUrl,
                    });
                    continue;
                }
                if (pago.usado_at)
                    continue;
                const zona = pago.referencia_id.replace(/^lugar-/, '');
                const nombreLugar = /^lugar\b/i.test(zona) ? zona : `Lugar ${zona}`;
                const lote = pago.evento_id
                    ? (await this.estacionamientosRepository.list({
                        evento_id: pago.evento_id,
                    }))[0]
                    : null;
                const url = this.qrService.buildEstacionamientoLugarUrl(origin, pago.id);
                const qrDataUrl = await this.qrService.generateDataUrl(url);
                estacionamiento.push({
                    pagoId: pago.id,
                    referenciaId: pago.referencia_id,
                    nombre: nombreLugar,
                    lugar: lote?.lugar ?? '',
                    monto,
                    fecha: pago.created_at,
                    url,
                    qrDataUrl,
                });
            }
        }
        const entradasUsuario = await this.entradasRepository.list({
            titular_id: user.id,
        });
        for (const entrada of entradasUsuario) {
            if (entradasIncluidas.has(entrada.id))
                continue;
            if (entrada.status === 'cancelada' || entrada.status === 'usada' || entrada.status === 'expirada')
                continue;
            const data = await this.entradasService.generarQr(entrada.token, origin);
            entradas.push({
                pagoId: '',
                referenciaId: entrada.id,
                eventoId: entrada.evento_id,
                token: entrada.token,
                nombre: data.eventName || 'Entrada',
                monto: 0,
                fecha: entrada.created_at,
                status: entrada.status,
                url: data.url,
                qrDataUrl: data.qrDataUrl,
            });
        }
        const eventosConTicket = Array.from(new Set(entradasUsuario
            .filter((e) => e.status === 'valida' || e.status === 'usada')
            .map((e) => e.evento_id)));
        entradas.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        const saldoTotal = [...entradas, ...catering, ...estacionamiento].reduce((acc, item) => acc + item.monto, 0);
        return {
            saldoTotal,
            eventosConTicket,
            tarjetas: { entradas, catering, estacionamiento },
        };
    }
};
exports.BilleteraService = BilleteraService;
exports.BilleteraService = BilleteraService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [pagos_repository_1.PagosRepository,
        entradas_repository_1.EntradasRepository,
        entradas_service_1.EntradasService,
        catering_repository_1.CateringRepository,
        estacionamientos_repository_1.EstacionamientosRepository,
        qr_service_1.QrService])
], BilleteraService);
//# sourceMappingURL=billetera.service.js.map