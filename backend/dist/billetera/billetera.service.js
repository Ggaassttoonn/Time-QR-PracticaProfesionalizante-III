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
exports.saldoDeTicketsActivos = saldoDeTicketsActivos;
const common_1 = require("@nestjs/common");
const pagos_repository_1 = require("../pagos/pagos.repository");
const entradas_repository_1 = require("../entradas/entradas.repository");
const catering_repository_1 = require("../catering/catering.repository");
const estacionamientos_repository_1 = require("../estacionamientos/estacionamientos.repository");
const qr_service_1 = require("../qr/qr.service");
const uuid_helper_1 = require("../common/helpers/uuid.helper");
const ESTADOS_HISTORIAL = ['usada', 'expirada', 'cancelada'];
function saldoDeTicketsActivos(items) {
    return items
        .filter((item) => !ESTADOS_HISTORIAL.includes(item.status ?? ''))
        .reduce((acc, item) => acc + item.monto, 0);
}
let BilleteraService = class BilleteraService {
    pagosRepository;
    entradasRepository;
    cateringRepository;
    estacionamientosRepository;
    qrService;
    constructor(pagosRepository, entradasRepository, cateringRepository, estacionamientosRepository, qrService) {
        this.pagosRepository = pagosRepository;
        this.entradasRepository = entradasRepository;
        this.cateringRepository = cateringRepository;
        this.estacionamientosRepository = estacionamientosRepository;
        this.qrService = qrService;
    }
    async obtener(user, origin) {
        const [pagos, entradasUsuario] = await Promise.all([
            this.pagosRepository.listAprobadosByUsuarioConRelaciones(user.id),
            this.entradasRepository.listConEventoByTitular(user.id),
        ]);
        const cateringIds = new Set();
        const estacionamientoIds = new Set();
        const estacionamientoEventoIds = new Set();
        for (const pago of pagos) {
            if (!pago.esConsumoDisponibleEnBilletera() || !pago.referencia_id) {
                continue;
            }
            if (pago.concepto === 'catering' && (0, uuid_helper_1.isUuid)(pago.referencia_id)) {
                cateringIds.add(pago.referencia_id);
            }
            else if (pago.concepto === 'estacionamiento') {
                if ((0, uuid_helper_1.isUuid)(pago.referencia_id)) {
                    estacionamientoIds.add(pago.referencia_id);
                }
                else if (pago.evento_id) {
                    estacionamientoEventoIds.add(pago.evento_id);
                }
            }
        }
        const [cateringItems, estById, estByEvento] = await Promise.all([
            this.cateringRepository.findByIds([...cateringIds]),
            this.estacionamientosRepository.findByIds([...estacionamientoIds]),
            this.estacionamientosRepository.findByEventoIds([
                ...estacionamientoEventoIds,
            ]),
        ]);
        const cateringMap = new Map(cateringItems.map((item) => [item.id, item]));
        const estByIdMap = new Map(estById.map((item) => [item.id, item]));
        const estByEventoMap = new Map();
        for (const item of estByEvento) {
            if (item.evento_id && !estByEventoMap.has(item.evento_id)) {
                estByEventoMap.set(item.evento_id, item);
            }
        }
        const entradas = [];
        const catering = [];
        const estacionamiento = [];
        const entradasIncluidas = new Set();
        const qrPendientes = [];
        const conQr = (tarjeta) => {
            qrPendientes.push(this.qrService.generateDataUrl(tarjeta.url).then((qr) => {
                tarjeta.qrDataUrl = qr;
            }));
            return tarjeta;
        };
        for (const pago of pagos) {
            const monto = pago.getMontoNumerico();
            if (pago.concepto === 'evento' && pago.entrada_id) {
                const entrada = pago.entrada;
                if (!entrada || !entrada.esMostrableEnBilletera())
                    continue;
                const url = this.qrService.buildEntradaUrl(origin, entrada.token);
                entradasIncluidas.add(entrada.id);
                entradas.push(conQr({
                    pagoId: pago.id,
                    referenciaId: entrada.id,
                    eventoId: entrada.evento_id,
                    token: entrada.token,
                    nombre: entrada.evento?.nombre || pago.evento?.nombre || 'Entrada',
                    monto,
                    fecha: pago.created_at,
                    status: entrada.status,
                    url,
                    qrDataUrl: '',
                }));
                continue;
            }
            if (pago.concepto === 'catering' && pago.referencia_id) {
                if (!(0, uuid_helper_1.isUuid)(pago.referencia_id))
                    continue;
                if (pago.fueUsado())
                    continue;
                const item = cateringMap.get(pago.referencia_id);
                if (!item)
                    continue;
                const url = this.qrService.buildCateringConsumoUrl(origin, pago.id);
                catering.push(conQr({
                    pagoId: pago.id,
                    referenciaId: item.id,
                    nombre: item.nombre,
                    categoria: item.categoria,
                    monto,
                    fecha: pago.created_at,
                    url,
                    qrDataUrl: '',
                }));
                continue;
            }
            if (pago.concepto === 'estacionamiento' && pago.referencia_id) {
                if (pago.fueUsado())
                    continue;
                if ((0, uuid_helper_1.isUuid)(pago.referencia_id)) {
                    const item = estByIdMap.get(pago.referencia_id);
                    if (!item)
                        continue;
                    const url = this.qrService.buildEstacionamientoConsumoUrl(origin, pago.id);
                    estacionamiento.push(conQr({
                        pagoId: pago.id,
                        referenciaId: item.id,
                        nombre: item.nombre,
                        lugar: item.lugar,
                        monto,
                        fecha: pago.created_at,
                        url,
                        qrDataUrl: '',
                    }));
                    continue;
                }
                const zona = pago.referencia_id.replace(/^lugar-/, '');
                const nombreLugar = /^lugar\b/i.test(zona) ? zona : `Lugar ${zona}`;
                const lote = pago.evento_id
                    ? (estByEventoMap.get(pago.evento_id) ?? null)
                    : null;
                const url = this.qrService.buildEstacionamientoLugarUrl(origin, pago.id);
                estacionamiento.push(conQr({
                    pagoId: pago.id,
                    referenciaId: pago.referencia_id,
                    nombre: nombreLugar,
                    lugar: lote?.lugar ?? '',
                    monto,
                    fecha: pago.created_at,
                    url,
                    qrDataUrl: '',
                }));
            }
        }
        for (const entrada of entradasUsuario) {
            if (entradasIncluidas.has(entrada.id))
                continue;
            if (!entrada.esMostrableEnBilletera())
                continue;
            const url = this.qrService.buildEntradaUrl(origin, entrada.token);
            entradas.push(conQr({
                pagoId: '',
                referenciaId: entrada.id,
                eventoId: entrada.evento_id,
                token: entrada.token,
                nombre: entrada.evento?.nombre || 'Entrada',
                monto: 0,
                fecha: entrada.created_at,
                status: entrada.status,
                url,
                qrDataUrl: '',
            }));
        }
        await Promise.all(qrPendientes);
        const eventosConTicket = Array.from(new Set(entradasUsuario
            .filter((e) => e.esMostrableEnBilletera() || e.fueUsada())
            .map((e) => e.evento_id)));
        entradas.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        const saldoTotal = saldoDeTicketsActivos([
            ...entradas,
            ...catering,
            ...estacionamiento,
        ]);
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
        catering_repository_1.CateringRepository,
        estacionamientos_repository_1.EstacionamientosRepository,
        qr_service_1.QrService])
], BilleteraService);
//# sourceMappingURL=billetera.service.js.map