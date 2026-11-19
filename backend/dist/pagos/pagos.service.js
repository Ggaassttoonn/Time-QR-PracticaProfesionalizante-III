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
var PagosService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PagosService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const pagos_repository_1 = require("./pagos.repository");
const webhook_notificaciones_repository_1 = require("./webhook-notificaciones.repository");
const eventos_repository_1 = require("../eventos/eventos.repository");
const entradas_repository_1 = require("../entradas/entradas.repository");
const roles_helper_1 = require("../common/helpers/roles.helper");
function textoDe(v) {
    return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}
let PagosService = class PagosService {
    static { PagosService_1 = this; }
    pagosRepository;
    webhookNotificacionesRepository;
    eventosRepository;
    entradasRepository;
    constructor(pagosRepository, webhookNotificacionesRepository, eventosRepository, entradasRepository) {
        this.pagosRepository = pagosRepository;
        this.webhookNotificacionesRepository = webhookNotificacionesRepository;
        this.eventosRepository = eventosRepository;
        this.entradasRepository = entradasRepository;
    }
    get accessToken() {
        return process.env.MP_ACCESS_TOKEN?.trim() || undefined;
    }
    get webhookSecret() {
        return (process.env.MP_WEBHOOK_SECRET?.trim() ||
            process.env.MP_APP_SECRET?.trim() ||
            undefined);
    }
    get publicKey() {
        return process.env.MP_PUBLIC_KEY?.trim() || undefined;
    }
    get sandboxMode() {
        return !this.accessToken || process.env.MP_MODE === 'sandbox';
    }
    checkoutUrl(data) {
        if (data.init_point)
            return data.init_point;
        if (data.sandbox_init_point)
            return data.sandbox_init_point;
        if (data.id) {
            return `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=${data.id}`;
        }
        return '';
    }
    get frontendUrl() {
        return (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    }
    get backendUrl() {
        return process.env.BACKEND_URL?.replace(/\/$/, '');
    }
    async iniciar(user, eventoId) {
        if (user.rol === 'organizer') {
            throw new common_1.ForbiddenException('Los organizadores no pueden comprar entradas');
        }
        const evento = await this.eventosRepository.findById(eventoId);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        if (evento.estado !== 'publicado') {
            throw new common_1.ForbiddenException('El evento no esta publicado');
        }
        const precio = Number(evento.precio);
        if ((0, roles_helper_1.isAdmin)(user)) {
            return this.aprobarGratisParaAdmin(user, 'evento', evento.id, evento.id, Number.isFinite(precio) && precio > 0 ? precio : 0);
        }
        if (!(precio > 0)) {
            throw new common_1.BadRequestException('Este evento es gratuito, pedi la entrada directamente');
        }
        await this.confirmarPendienteAnterior(user.id, 'evento', evento.id);
        const pago = await this.pagosRepository.create({
            concepto: 'evento',
            referencia_id: evento.id,
            evento_id: evento.id,
            usuario_id: user.id,
            monto: precio,
        });
        if (this.sandboxMode) {
            const mpPayment = {
                id: `sandbox-${pago.id}`,
                status: 'approved',
                external_reference: pago.id,
                transaction_amount: precio,
                currency_id: 'ARS',
            };
            await this.finalizar(pago, mpPayment);
            await this.pagosRepository.setPreference(pago.id, 'sandbox');
            return {
                pagoId: pago.id,
                preferenceId: 'sandbox',
                initPoint: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
            };
        }
        if (!this.accessToken) {
            throw new common_1.BadRequestException('Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN');
        }
        const canAutoReturn = /^https:\/\//i.test(this.frontendUrl);
        const isTestBuyerEmail = /@testuser\.com$/i.test(user.email ?? '');
        const preferenceBody = {
            items: [
                {
                    title: evento.nombre,
                    quantity: 1,
                    unit_price: precio,
                    currency_id: 'ARS',
                },
            ],
            ...(isTestBuyerEmail
                ? {
                    payer: {
                        name: user.nombre,
                        email: user.email,
                    },
                }
                : {}),
            external_reference: pago.id,
            back_urls: {
                success: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
                failure: `${this.frontendUrl}/checkout/failure?pagoId=${pago.id}`,
                pending: `${this.frontendUrl}/checkout/pending?pagoId=${pago.id}`,
            },
            ...(canAutoReturn ? { auto_return: 'approved' } : {}),
            ...(this.backendUrl
                ? { notification_url: `${this.backendUrl}/api/pagos/webhook` }
                : {}),
        };
        let data;
        try {
            const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.accessToken}`,
                },
                body: JSON.stringify(preferenceBody),
            });
            data = (await res.json());
            if (!res.ok || !data.id) {
                throw new Error(`respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`);
            }
        }
        catch (error) {
            console.error('[pagos] error creando preferencia en Mercado Pago:', error instanceof Error ? error.message : error);
            throw new common_1.BadRequestException('No se pudo iniciar el pago con Mercado Pago');
        }
        await this.pagosRepository.setPreference(pago.id, data.id ?? '');
        return {
            pagoId: pago.id,
            preferenceId: data.id ?? '',
            initPoint: this.checkoutUrl(data),
            monto: precio,
            publicKey: this.publicKey ?? null,
        };
    }
    async procesarTarjeta(user, pagoId, body) {
        const pago = await this.pagosRepository.findById(pagoId);
        if (!pago) {
            throw new common_1.NotFoundException('Pago no encontrado');
        }
        if (pago.usuario_id !== user.id) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (pago.estado !== 'pendiente') {
            throw new common_1.ConflictException('Este pago ya fue procesado');
        }
        if (this.sandboxMode || !this.accessToken) {
            throw new common_1.BadRequestException('Los pagos con tarjeta no estan disponibles: falta configurar MP_ACCESS_TOKEN');
        }
        const token = typeof body?.token === 'string' ? body.token.trim() : '';
        let paymentMethodId = typeof body?.payment_method_id === 'string'
            ? body.payment_method_id.trim()
            : '';
        let issuerId = body?.issuer_id;
        const email = typeof body?.payer?.email === 'string' && body.payer.email.trim()
            ? body.payer.email.trim()
            : user.email;
        const installments = Math.max(1, Math.trunc(Number(body?.installments)) || 1);
        const identification = body?.payer?.identification;
        const cardId = body?.card_id != null && body.card_id !== '' ? textoDe(body.card_id) : '';
        let payer;
        if (cardId) {
            const customerId = await this.pagosRepository.getMpCustomerId(user.id);
            const tarjeta = customerId
                ? (await this.listarTarjetasMp(customerId)).find((c) => String(c.id) === cardId)
                : undefined;
            if (!customerId || !tarjeta) {
                throw new common_1.BadRequestException('La tarjeta guardada no existe');
            }
            paymentMethodId = tarjeta.payment_method?.id ?? '';
            issuerId = tarjeta.issuer?.id;
            payer = { type: 'customer', id: customerId };
        }
        else {
            payer = {
                email,
                ...(identification?.type && identification?.number
                    ? {
                        identification: {
                            type: textoDe(identification.type),
                            number: textoDe(identification.number),
                        },
                    }
                    : {}),
            };
        }
        if (!token || !paymentMethodId || (!cardId && !email)) {
            throw new common_1.BadRequestException('Datos de la tarjeta incompletos');
        }
        const paymentBody = {
            transaction_amount: Number(pago.monto),
            token,
            installments,
            payment_method_id: paymentMethodId,
            ...(typeof issuerId === 'string' || typeof issuerId === 'number'
                ? { issuer_id: Number(issuerId) || String(issuerId) }
                : {}),
            description: `Pago ${pago.concepto}`,
            external_reference: pago.id,
            payer,
            ...(this.backendUrl
                ? { notification_url: `${this.backendUrl}/api/pagos/webhook` }
                : {}),
        };
        const idempotencyKey = (0, node_crypto_1.createHash)('sha256')
            .update(`${pago.id}:${token}`)
            .digest('hex')
            .slice(0, 48);
        let mpPayment;
        try {
            const res = await fetch('https://api.mercadopago.com/v1/payments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.accessToken}`,
                    'X-Idempotency-Key': idempotencyKey,
                },
                body: JSON.stringify(paymentBody),
            });
            mpPayment = (await res.json());
            if (!res.ok || !mpPayment?.id) {
                throw new Error(`respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(mpPayment)}`);
            }
        }
        catch (error) {
            console.error('[pagos] error cobrando con tarjeta en Mercado Pago:', error instanceof Error ? error.message : error);
            throw new common_1.BadRequestException('No se pudo procesar el pago con la tarjeta. Revisa los datos e intenta nuevamente');
        }
        const actualizado = await this.finalizar(pago, mpPayment);
        let tarjetaGuardada = false;
        if (!cardId && body?.guardar === true && mpPayment.status === 'approved') {
            tarjetaGuardada = await this.guardarTarjeta(user, token);
        }
        let entrada = null;
        if (actualizado.entrada_id) {
            const found = await this.entradasRepository.findById(actualizado.entrada_id);
            if (found)
                entrada = { token: found.token, status: found.status };
        }
        return {
            pago: actualizado,
            entrada,
            mpStatus: mpPayment.status,
            mpStatusDetail: mpPayment.status_detail ?? null,
            tarjetaGuardada,
        };
    }
    async mpJson(path, init = {}) {
        try {
            const res = await fetch(`https://api.mercadopago.com${path}`, {
                ...init,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.accessToken}`,
                },
            });
            const data = (await res.json().catch(() => null));
            if (!res.ok) {
                console.error(`[pagos] Mercado Pago respondio ${res.status} en ${init.method ?? 'GET'} ${path.split('?')[0]}`);
                return null;
            }
            return (data ?? {});
        }
        catch (error) {
            console.error('[pagos] error llamando a Mercado Pago:', error instanceof Error ? error.message : error);
            return null;
        }
    }
    async listarTarjetasMp(customerId) {
        const data = await this.mpJson(`/v1/customers/${encodeURIComponent(customerId)}/cards`);
        return Array.isArray(data) ? data : [];
    }
    async obtenerOCrearCustomer(user) {
        const guardado = await this.pagosRepository.getMpCustomerId(user.id);
        if (guardado)
            return guardado;
        const busqueda = await this.mpJson(`/v1/customers/search?email=${encodeURIComponent(user.email)}`);
        let customerId = busqueda?.results?.[0]?.id ?? null;
        if (!customerId) {
            const creado = await this.mpJson('/v1/customers', {
                method: 'POST',
                body: JSON.stringify({ email: user.email, first_name: user.nombre }),
            });
            customerId = creado?.id ?? null;
        }
        if (customerId) {
            await this.pagosRepository.setMpCustomerId(user.id, customerId);
        }
        return customerId;
    }
    async guardarTarjeta(user, token) {
        try {
            const customerId = await this.obtenerOCrearCustomer(user);
            if (!customerId)
                return false;
            const card = await this.mpJson(`/v1/customers/${encodeURIComponent(customerId)}/cards`, { method: 'POST', body: JSON.stringify({ token }) });
            return Boolean(card?.id);
        }
        catch (error) {
            console.error('[pagos] no se pudo guardar la tarjeta:', error instanceof Error ? error.message : error);
            return false;
        }
    }
    async listarTarjetas(user) {
        if (this.sandboxMode || !this.accessToken)
            return { tarjetas: [] };
        const customerId = await this.pagosRepository.getMpCustomerId(user.id);
        if (!customerId)
            return { tarjetas: [] };
        const cards = await this.listarTarjetasMp(customerId);
        return {
            tarjetas: cards.map((c) => ({
                id: String(c.id),
                ultimos4: c.last_four_digits ?? '',
                marca: c.payment_method?.name ?? c.payment_method?.id ?? 'Tarjeta',
                tipo: c.payment_method?.payment_type_id ?? null,
                logo: c.payment_method?.secure_thumbnail ?? null,
                vencimiento: c.expiration_month && c.expiration_year
                    ? `${String(c.expiration_month).padStart(2, '0')}/${String(c.expiration_year).slice(-2)}`
                    : null,
                codigoLargo: c.security_code?.length ?? 3,
            })),
        };
    }
    async eliminarTarjeta(user, cardId) {
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(cardId)) {
            throw new common_1.BadRequestException('Tarjeta invalida');
        }
        if (this.sandboxMode || !this.accessToken) {
            throw new common_1.NotFoundException('Tarjeta no encontrada');
        }
        const customerId = await this.pagosRepository.getMpCustomerId(user.id);
        if (!customerId) {
            throw new common_1.NotFoundException('Tarjeta no encontrada');
        }
        const cards = await this.listarTarjetasMp(customerId);
        if (!cards.some((c) => String(c.id) === cardId)) {
            throw new common_1.NotFoundException('Tarjeta no encontrada');
        }
        const res = await this.mpJson(`/v1/customers/${encodeURIComponent(customerId)}/cards/${encodeURIComponent(cardId)}`, { method: 'DELETE' });
        if (res === null) {
            throw new common_1.BadRequestException('No se pudo eliminar la tarjeta');
        }
        return { ok: true };
    }
    async iniciarPago(user, concepto, referenciaId, titulo, precio, eventoId) {
        if ((0, roles_helper_1.isAdmin)(user)) {
            const monto = Number.isFinite(precio) && precio > 0 ? precio : 0;
            return this.aprobarGratisParaAdmin(user, concepto, referenciaId, eventoId, monto);
        }
        if (!(precio > 0)) {
            throw new common_1.BadRequestException('Este item es gratuito');
        }
        if ((concepto === 'catering' || concepto === 'estacionamiento') &&
            user.rol !== 'admin' &&
            user.rol !== 'organizer') {
            if (!eventoId) {
                throw new common_1.ForbiddenException('Primero debés comprar el ticket del evento antes de pagar catering o estacionamiento');
            }
            const entradasUsuario = await this.entradasRepository.list({
                evento_id: eventoId,
                titular_id: user.id,
            });
            const tieneTicket = entradasUsuario.some((e) => e.status === 'valida' || e.status === 'usada');
            if (!tieneTicket) {
                throw new common_1.ForbiddenException('Primero debés comprar el ticket del evento antes de pagar catering o estacionamiento');
            }
        }
        return this.iniciarGenerico(user, concepto, referenciaId, titulo, precio, eventoId);
    }
    async aprobarGratisParaAdmin(user, concepto, referenciaId, eventoId, precio) {
        const pago = await this.pagosRepository.create({
            concepto,
            referencia_id: referenciaId,
            evento_id: eventoId ?? (concepto === 'evento' ? referenciaId : null),
            usuario_id: user.id,
            monto: precio,
        });
        const mpPayment = {
            id: `admin-${pago.id}`,
            status: 'approved',
            external_reference: pago.id,
            transaction_amount: precio,
            currency_id: 'ARS',
        };
        await this.finalizar(pago, mpPayment);
        await this.pagosRepository.setPreference(pago.id, 'admin');
        return {
            pagoId: pago.id,
            preferenceId: 'sandbox',
            initPoint: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
            gratis: true,
        };
    }
    async confirmarPendienteAnterior(usuarioId, concepto, referenciaId) {
        if (this.sandboxMode || !this.accessToken)
            return;
        const existente = await this.pagosRepository.findLatestByUsuarioYReferencia(usuarioId, concepto, referenciaId);
        if (existente?.estado !== 'pendiente')
            return;
        const mpPayment = await this.buscarPagoEnMp(existente.id);
        if (mpPayment?.status === 'approved') {
            await this.finalizar(existente, mpPayment);
        }
    }
    async iniciarGenerico(user, concepto, referenciaId, titulo, precio, eventoId) {
        await this.confirmarPendienteAnterior(user.id, concepto, referenciaId);
        const pago = await this.pagosRepository.create({
            concepto,
            referencia_id: referenciaId,
            evento_id: eventoId ?? (concepto === 'evento' ? referenciaId : null),
            usuario_id: user.id,
            monto: precio,
        });
        if (this.sandboxMode) {
            const mpPayment = {
                id: `sandbox-${pago.id}`,
                status: 'approved',
                external_reference: pago.id,
                transaction_amount: precio,
                currency_id: 'ARS',
            };
            await this.finalizar(pago, mpPayment);
            await this.pagosRepository.setPreference(pago.id, 'sandbox');
            return {
                pagoId: pago.id,
                preferenceId: 'sandbox',
                initPoint: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
            };
        }
        if (!this.accessToken) {
            throw new common_1.BadRequestException('Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN');
        }
        const canAutoReturn = /^https:\/\//i.test(this.frontendUrl);
        const isTestBuyerEmail = /@testuser\.com$/i.test(user.email ?? '');
        const preferenceBody = {
            items: [
                { title: titulo, quantity: 1, unit_price: precio, currency_id: 'ARS' },
            ],
            ...(isTestBuyerEmail
                ? { payer: { name: user.nombre, email: user.email } }
                : {}),
            external_reference: pago.id,
            back_urls: {
                success: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
                failure: `${this.frontendUrl}/checkout/failure?pagoId=${pago.id}`,
                pending: `${this.frontendUrl}/checkout/pending?pagoId=${pago.id}`,
            },
            ...(canAutoReturn ? { auto_return: 'approved' } : {}),
            ...(this.backendUrl
                ? { notification_url: `${this.backendUrl}/api/pagos/webhook` }
                : {}),
        };
        let data;
        try {
            const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.accessToken}`,
                },
                body: JSON.stringify(preferenceBody),
            });
            data = (await res.json());
            if (!res.ok || !data.id) {
                throw new Error(`respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`);
            }
        }
        catch (error) {
            console.error('[pagos] error creando preferencia en Mercado Pago:', error instanceof Error ? error.message : error);
            throw new common_1.BadRequestException('No se pudo iniciar el pago con Mercado Pago');
        }
        await this.pagosRepository.setPreference(pago.id, data.id ?? '');
        return {
            pagoId: pago.id,
            preferenceId: data.id ?? '',
            initPoint: this.checkoutUrl(data),
            monto: precio,
            publicKey: this.publicKey ?? null,
        };
    }
    async checkoutDineroEnCuenta(user, pagoId) {
        const pago = await this.pagosRepository.findById(pagoId);
        if (!pago) {
            throw new common_1.NotFoundException('Pago no encontrado');
        }
        if (pago.usuario_id !== user.id) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (pago.estado !== 'pendiente') {
            throw new common_1.ConflictException('Este pago ya fue procesado');
        }
        if (this.sandboxMode || !this.accessToken) {
            throw new common_1.BadRequestException('Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN');
        }
        const canAutoReturn = /^https:\/\//i.test(this.frontendUrl);
        const preferenceBody = {
            items: [
                {
                    title: `Time QR - ${pago.concepto}`,
                    quantity: 1,
                    unit_price: Number(pago.monto),
                    currency_id: 'ARS',
                },
            ],
            purpose: 'wallet_purchase',
            payment_methods: {
                excluded_payment_types: [
                    { id: 'credit_card' },
                    { id: 'debit_card' },
                    { id: 'prepaid_card' },
                    { id: 'ticket' },
                    { id: 'atm' },
                    { id: 'bank_transfer' },
                ],
                installments: 1,
            },
            external_reference: pago.id,
            back_urls: {
                success: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
                failure: `${this.frontendUrl}/checkout/failure?pagoId=${pago.id}`,
                pending: `${this.frontendUrl}/checkout/pending?pagoId=${pago.id}`,
            },
            ...(canAutoReturn ? { auto_return: 'approved' } : {}),
            ...(this.backendUrl
                ? { notification_url: `${this.backendUrl}/api/pagos/webhook` }
                : {}),
        };
        let data;
        try {
            const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.accessToken}`,
                },
                body: JSON.stringify(preferenceBody),
            });
            data = (await res.json());
            if (!res.ok || !data.id) {
                throw new Error(`respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`);
            }
        }
        catch (error) {
            console.error('[pagos] error creando preferencia de dinero en cuenta:', error instanceof Error ? error.message : error);
            throw new common_1.BadRequestException('No se pudo iniciar el pago con dinero en cuenta');
        }
        return { pagoId: pago.id, initPoint: this.checkoutUrl(data) };
    }
    async obtenerEstado(user, pagoId) {
        let pago = await this.pagosRepository.findById(pagoId);
        if (!pago) {
            throw new common_1.NotFoundException('Pago no encontrado');
        }
        const evento = pago.evento_id
            ? await this.eventosRepository.findById(pago.evento_id)
            : null;
        const autorizado = pago.usuario_id === user.id ||
            (0, roles_helper_1.isAdmin)(user) ||
            (evento && (0, roles_helper_1.canManageEvent)(user, evento.organizador_id));
        if (!autorizado) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (pago.estado === 'pendiente') {
            if (this.sandboxMode) {
                pago = await this.finalizar(pago, {
                    id: `sandbox-${pago.id}`,
                    status: 'approved',
                    external_reference: pago.id,
                    transaction_amount: Number(pago.monto),
                    currency_id: 'ARS',
                });
            }
            else if (this.accessToken) {
                const mpPayment = await this.buscarPagoEnMp(pago.id);
                if (mpPayment) {
                    pago = await this.finalizar(pago, mpPayment);
                }
            }
        }
        let entrada = null;
        if (pago.entrada_id) {
            const found = await this.entradasRepository.findById(pago.entrada_id);
            if (found)
                entrada = { token: found.token, status: found.status };
        }
        return { pago, entrada };
    }
    async cancelarEntrada(user, token) {
        const entrada = await this.entradasRepository.findByToken(token);
        if (!entrada) {
            throw new common_1.NotFoundException('Entrada no encontrada');
        }
        const evento = await this.eventosRepository.findById(entrada.evento_id);
        if (!evento) {
            throw new common_1.NotFoundException('Evento no encontrado');
        }
        const esTitular = entrada.titular_id === user.id;
        if (!esTitular &&
            !(0, roles_helper_1.isAdmin)(user) &&
            !(0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (entrada.status === 'usada') {
            throw new common_1.ConflictException('No se puede cancelar una entrada ya usada');
        }
        if (entrada.status === 'cancelada') {
            throw new common_1.ConflictException('La entrada ya esta cancelada');
        }
        const pago = await this.pagosRepository.findByEntradaId(entrada.id);
        let mpRefundId = null;
        let reembolsoMpPendiente = false;
        if (pago && !this.sandboxMode && this.accessToken && pago.mp_payment_id) {
            mpRefundId = await this.reembolsarEnMp(pago.mp_payment_id);
            if (!mpRefundId) {
                reembolsoMpPendiente = true;
                console.warn(`[pagos] no se pudo reembolsar en MP el payment ${pago.mp_payment_id}; se continua con reembolso local (manual en MP).`);
            }
        }
        return this.pagosRepository.transaction(async (client) => {
            let entradaActualizada;
            try {
                entradaActualizada = await this.entradasRepository.cancelarConClient(client, entrada.id);
            }
            catch (error) {
                if (error instanceof Error && error.message === 'ENTRADA_YA_USADA') {
                    throw new common_1.ConflictException('No se puede cancelar una entrada ya usada');
                }
                throw error;
            }
            let pagoActualizado = null;
            if (pago) {
                const pagoLock = await client.query(`SELECT * FROM pagos WHERE id = $1 AND estado = 'aprobado' FOR UPDATE`, [pago.id]);
                if (pagoLock.rows[0]) {
                    const result = await client.query(`UPDATE pagos
             SET estado = 'reembolsado', mp_refund_id = $1, reembolsado_at = NOW()
             WHERE id = $2
             RETURNING *`, [mpRefundId, pago.id]);
                    pagoActualizado = result.rows[0];
                }
            }
            return {
                entrada: { ...entradaActualizada, eventName: evento.nombre },
                pago: pagoActualizado,
                reembolsoMpPendiente,
            };
        });
    }
    async cancelarPago(user, pagoId) {
        const pago = await this.pagosRepository.findById(pagoId);
        if (!pago) {
            throw new common_1.NotFoundException('Pago no encontrado');
        }
        const esTitular = pago.usuario_id === user.id;
        let autorizado = esTitular || (0, roles_helper_1.isAdmin)(user);
        if (!autorizado && pago.evento_id) {
            const evento = await this.eventosRepository.findById(pago.evento_id);
            if (evento && (0, roles_helper_1.canManageEvent)(user, evento.organizador_id)) {
                autorizado = true;
            }
        }
        if (!autorizado) {
            throw new common_1.ForbiddenException('No autorizado');
        }
        if (pago.estado === 'reembolsado') {
            throw new common_1.ConflictException('El pago ya fue reembolsado');
        }
        if (pago.estado !== 'aprobado') {
            throw new common_1.ConflictException('Solo se pueden cancelar pagos aprobados');
        }
        if (pago.usado_at) {
            throw new common_1.ConflictException('No se puede cancelar un pago que ya fue utilizado');
        }
        if (pago.concepto === 'evento' && pago.entrada_id) {
            const entrada = await this.entradasRepository.findById(pago.entrada_id);
            if (entrada) {
                return this.cancelarEntrada(user, entrada.token);
            }
        }
        let mpRefundId = null;
        let reembolsoMpPendiente = false;
        if (!this.sandboxMode && this.accessToken && pago.mp_payment_id) {
            mpRefundId = await this.reembolsarEnMp(pago.mp_payment_id);
            if (!mpRefundId) {
                reembolsoMpPendiente = true;
                console.warn(`[pagos] no se pudo reembolsar en MP el payment ${pago.mp_payment_id}; se continua con reembolso local (manual en MP).`);
            }
        }
        return this.pagosRepository.transaction(async (client) => {
            const pagoLock = await client.query(`SELECT * FROM pagos WHERE id = $1 AND estado = 'aprobado' FOR UPDATE`, [pagoId]);
            const actual = pagoLock.rows[0];
            if (!actual) {
                throw new common_1.ConflictException('El pago ya no esta disponible para cancelar');
            }
            if (actual.usado_at) {
                throw new common_1.ConflictException('No se puede cancelar un pago que ya fue utilizado');
            }
            const result = await client.query(`UPDATE pagos
         SET estado = 'reembolsado', mp_refund_id = $1, reembolsado_at = NOW()
         WHERE id = $2
         RETURNING *`, [mpRefundId, pagoId]);
            return { pago: result.rows[0], entrada: null, reembolsoMpPendiente };
        });
    }
    static SAFE_MP_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
    isValidMpId(id) {
        if (typeof id !== 'string' && typeof id !== 'number')
            return false;
        return PagosService_1.SAFE_MP_ID_RE.test(String(id));
    }
    async reembolsarEnMp(paymentId) {
        if (!this.isValidMpId(paymentId)) {
            return null;
        }
        try {
            const idempotencyKey = (0, node_crypto_1.createHash)('sha256')
                .update(`refund:${paymentId}`)
                .digest('hex')
                .slice(0, 48);
            const res = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}/refunds`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                    'X-Idempotency-Key': idempotencyKey,
                },
            });
            const data = (await res.json().catch(() => null));
            if (!res.ok) {
                console.error(`[pagos] error reembolsando en Mercado Pago (payment ${paymentId}, status ${res.status})`);
                return null;
            }
            return data?.id != null ? String(data.id) : 'ok';
        }
        catch (error) {
            console.error(`[pagos] excepcion reembolsando en Mercado Pago (payment ${paymentId}):`, error instanceof Error ? error.message : error);
            return null;
        }
    }
    async webhook(body, headers = {}, query = {}) {
        if (this.webhookSecret) {
            const valido = this.validarFirma(headers, query);
            if (!valido) {
                throw new common_1.UnauthorizedException('Firma de webhook invalida');
            }
        }
        const rawPaymentId = body?.data?.id ??
            body?.id ??
            (typeof body?.resource === 'string'
                ? body.resource.split('/').pop()
                : undefined);
        const paymentId = this.isValidMpId(rawPaymentId)
            ? String(rawPaymentId)
            : undefined;
        const tipo = typeof (body?.type ?? body?.topic ?? body?.action) === 'string'
            ? String(body?.type ?? body?.topic ?? body?.action).slice(0, 64)
            : undefined;
        await this.webhookNotificacionesRepository.registrar({
            tipo,
            paymentId,
            payload: body,
        });
        try {
            await this.procesarWebhook(body, headers, paymentId);
        }
        catch (err) {
            console.error('[webhook] error procesando notificacion:', err);
        }
        if (paymentId != null) {
            await this.webhookNotificacionesRepository.marcarProcesada(paymentId);
        }
        return { ok: true };
    }
    async procesarWebhook(body, headers, paymentId) {
        if (this.sandboxMode) {
            return;
        }
        if (!paymentId || !this.isValidMpId(paymentId)) {
            return;
        }
        if (!this.accessToken) {
            return;
        }
        const mpPayment = await this.obtenerPagoMp(String(paymentId));
        if (!mpPayment?.external_reference) {
            return;
        }
        const pago = await this.pagosRepository.findById(mpPayment.external_reference);
        if (!pago) {
            return;
        }
        if (pago.estado !== 'pendiente') {
            return;
        }
        const montoOk = mpPayment.transaction_amount != null &&
            Number(mpPayment.transaction_amount) === Number(pago.monto);
        const monedaOk = mpPayment.currency_id === 'ARS';
        const refOk = mpPayment.external_reference === pago.id;
        if (!montoOk || !monedaOk || !refOk) {
            await this.pagosRepository.marcarRechazado(pago.id, String(mpPayment.id), 'Importe o moneda no coinciden');
            return;
        }
        await this.finalizar(pago, mpPayment);
    }
    validarFirma(headers, query) {
        const signature = this.headerValue(headers, 'x-signature');
        const requestId = this.headerValue(headers, 'x-request-id');
        if (!signature || !requestId || !this.webhookSecret)
            return false;
        const rawDataId = this.queryValue(query, 'data.id');
        if (!rawDataId)
            return false;
        const dataId = /[a-zA-Z]/.test(rawDataId)
            ? rawDataId.toLowerCase()
            : rawDataId;
        const parts = signature
            .split(',')
            .reduce((acc, part) => {
            const [k, v] = part.split('=');
            if (k && v)
                acc[k.trim()] = v.trim();
            return acc;
        }, {});
        const ts = parts.ts;
        const v1 = parts.v1;
        if (!ts || !v1)
            return false;
        const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
        const hmac = (0, node_crypto_1.createHmac)('sha256', this.webhookSecret)
            .update(manifest)
            .digest('hex');
        try {
            return (0, node_crypto_1.timingSafeEqual)(Buffer.from(hmac), Buffer.from(v1));
        }
        catch {
            return false;
        }
    }
    headerValue(headers, name) {
        const v = headers[name] ?? headers[name.toLowerCase()];
        if (Array.isArray(v))
            return v[0];
        return v;
    }
    queryValue(query, name) {
        const v = query[name];
        if (Array.isArray(v))
            return v[0];
        return v;
    }
    async obtenerPagoMp(paymentId) {
        if (!this.isValidMpId(paymentId))
            return null;
        try {
            const res = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Bearer ${this.accessToken}` } });
            if (!res.ok)
                return null;
            return (await res.json());
        }
        catch {
            return null;
        }
    }
    async buscarPagoEnMp(pagoId) {
        if (!this.isValidMpId(pagoId))
            return null;
        try {
            const res = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(pagoId)}&sort=date_created&criteria=desc`, { headers: { Authorization: `Bearer ${this.accessToken}` } });
            if (!res.ok)
                return null;
            const data = (await res.json());
            return data.results?.[0] ?? null;
        }
        catch {
            return null;
        }
    }
    async finalizar(pago, mpPayment) {
        if (pago.estado !== 'pendiente')
            return pago;
        return this.pagosRepository.transaction(async (client) => {
            const actual = await this.pagosRepository.lockPendienteConClient(client, pago.id);
            if (!actual || actual.estado !== 'pendiente') {
                return actual ?? pago;
            }
            if (mpPayment.status === 'approved') {
                const montoValido = mpPayment.transaction_amount != null &&
                    Number(mpPayment.transaction_amount) === Number(actual.monto);
                const monedaValida = mpPayment.currency_id === 'ARS';
                const refValida = !mpPayment.external_reference ||
                    mpPayment.external_reference === actual.id;
                if (!montoValido || !monedaValida || !refValida) {
                    const rechazado = await this.pagosRepository.marcarRechazadoConClient(client, actual.id, String(mpPayment.id), 'Importe, moneda o referencia no coinciden con el pago registrado');
                    return rechazado ?? actual;
                }
                try {
                    let entradaId = null;
                    if (actual.concepto === 'evento' && actual.evento_id) {
                        const entrada = await this.entradasRepository.crearConClient(client, actual.evento_id, actual.usuario_id);
                        entradaId = entrada.id;
                    }
                    const actualizado = await this.pagosRepository.marcarAprobadoConClient(client, actual.id, entradaId, String(mpPayment.id));
                    return actualizado ?? actual;
                }
                catch (error) {
                    const detalle = error instanceof Error && error.message === 'AFORO_COMPLETO'
                        ? 'El evento alcanzo el aforo luego del pago; contactar soporte'
                        : 'No se pudo emitir la entrada luego del pago';
                    const actualizado = await this.pagosRepository.marcarRechazadoConClient(client, actual.id, String(mpPayment.id), detalle);
                    return actualizado ?? actual;
                }
            }
            if (['rejected', 'cancelled'].includes(mpPayment.status)) {
                const actualizado = await this.pagosRepository.marcarRechazadoConClient(client, actual.id, String(mpPayment.id), 'Pago rechazado en Mercado Pago');
                return actualizado ?? actual;
            }
            return actual;
        });
    }
};
exports.PagosService = PagosService;
exports.PagosService = PagosService = PagosService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [pagos_repository_1.PagosRepository,
        webhook_notificaciones_repository_1.WebhookNotificacionesRepository,
        eventos_repository_1.EventosRepository,
        entradas_repository_1.EntradasRepository])
], PagosService);
//# sourceMappingURL=pagos.service.js.map