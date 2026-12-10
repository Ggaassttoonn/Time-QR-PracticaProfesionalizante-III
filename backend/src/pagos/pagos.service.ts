// =============================================================================
// ARCHIVO: backend/src/pagos/pagos.service.ts
// FUNCION: Integracion con Mercado Pago (Checkout Pro / Bricks / sandbox),
// validacion criptografica HMAC de webhooks, acreditacion de entradas y reembolsos.
// =============================================================================
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
// (catering/estacionamientos se resuelven en los controllers para evitar deps circulares)
import { Entrada, Pago, Usuario } from '../common/domain.types';
import { canManageEvent, isAdmin } from '../common/helpers/roles.helper';

/** Convierte un valor no tipado del cliente a texto (solo strings y numeros). */
function textoDe(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

type MpPayment = {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount?: number;
  currency_id?: string;
};

type MpCard = {
  id: string | number;
  last_four_digits?: string;
  expiration_month?: number;
  expiration_year?: number;
  payment_method?: {
    id?: string;
    name?: string;
    payment_type_id?: string;
    secure_thumbnail?: string;
  };
  issuer?: { id?: number | string };
  security_code?: { length?: number };
};

type MpPreference = {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
};

type MpPaymentResponse = MpPayment & {
  status_detail?: string;
  message?: string;
};

export type ProcesarTarjetaBody = {
  token?: unknown;
  payment_method_id?: unknown;
  issuer_id?: unknown;
  installments?: unknown;
  card_id?: unknown;
  guardar?: unknown;
  payer?: {
    email?: unknown;
    identification?: { type?: unknown; number?: unknown };
  };
};

export type WebhookBody = {
  id?: unknown;
  type?: unknown;
  topic?: unknown;
  action?: unknown;
  resource?: unknown;
  data?: { id?: unknown };
};

@Injectable()
export class PagosService {
  constructor(
    private readonly pagosRepository: PagosRepository,
    private readonly webhookNotificacionesRepository: WebhookNotificacionesRepository,
    private readonly eventosRepository: EventosRepository,
    private readonly entradasRepository: EntradasRepository,
  ) {}

  private get accessToken(): string | undefined {
    return process.env.MP_ACCESS_TOKEN?.trim() || undefined;
  }

  private get webhookSecret(): string | undefined {
    return (
      process.env.MP_WEBHOOK_SECRET?.trim() ||
      process.env.MP_APP_SECRET?.trim() ||
      undefined
    );
  }

  private get publicKey(): string | undefined {
    return process.env.MP_PUBLIC_KEY?.trim() || undefined;
  }

  private get sandboxMode(): boolean {
    return !this.accessToken || process.env.MP_MODE === 'sandbox';
  }

  /**
   * Link publico del checkout de la preferencia. Mercado Pago lo devuelve en
   * `init_point` (o `sandbox_init_point`), pero si la respuesta no lo trae lo
   * reconstruimos con el id para que el pago nunca quede sin link (y el QR de
   * pago siempre se pueda generar).
   */
  private checkoutUrl(data: {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
  }): string {
    if (data.init_point) return data.init_point;
    if (data.sandbox_init_point) return data.sandbox_init_point;
    if (data.id) {
      return `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=${data.id}`;
    }
    return '';
  }

  private get frontendUrl(): string {
    return (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(
      /\/$/,
      '',
    );
  }

  private get backendUrl(): string | undefined {
    return process.env.BACKEND_URL?.replace(/\/$/, '');
  }

  async iniciar(user: Usuario, eventoId: string) {
    // Los organizadores administran eventos (crear/editar/borrar); no compran
    // entradas como un participante.
    if (user.rol === 'organizer') {
      throw new ForbiddenException(
        'Los organizadores no pueden comprar entradas',
      );
    }
    const evento = await this.eventosRepository.findById(eventoId);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }
    if (evento.estado !== 'publicado') {
      throw new ForbiddenException('El evento no esta publicado');
    }
    const precio = Number(evento.precio);
    if (isAdmin(user)) {
      return this.aprobarGratisParaAdmin(
        user,
        'evento',
        evento.id,
        evento.id,
        Number.isFinite(precio) && precio > 0 ? precio : 0,
      );
    }
    if (!(precio > 0)) {
      throw new BadRequestException(
        'Este evento es gratuito, pedi la entrada directamente',
      );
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
      throw new BadRequestException(
        'Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN',
      );
    }

    // Mercado Pago rechaza la preferencia entera (400 invalid_auto_return) si
    // back_urls no son https, asi que auto_return solo puede mandarse cuando
    // el frontend corre bajo https (en produccion sobre IP:puerto plano, no).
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

    let data: MpPreference;
    try {
      const res = await fetch(
        'https://api.mercadopago.com/checkout/preferences',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.accessToken}`,
          },
          body: JSON.stringify(preferenceBody),
        },
      );
      data = (await res.json()) as MpPreference;
      if (!res.ok || !data.id) {
        throw new Error(
          `respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`,
        );
      }
    } catch (error) {
      console.error(
        '[pagos] error creando preferencia en Mercado Pago:',
        error instanceof Error ? error.message : error,
      );
      throw new BadRequestException(
        'No se pudo iniciar el pago con Mercado Pago',
      );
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

  /**
   * Cobra un pago pendiente con la tarjeta tokenizada por el formulario
   * embebido (Card Payment Brick), sin sacar al comprador del sitio. El
   * importe sale siempre del pago guardado, nunca de lo que mande el cliente.
   */
  async procesarTarjeta(
    user: Usuario,
    pagoId: string,
    body: ProcesarTarjetaBody,
  ) {
    const pago = await this.pagosRepository.findById(pagoId);
    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }
    if (pago.usuario_id !== user.id) {
      throw new ForbiddenException('No autorizado');
    }
    if (pago.estado !== 'pendiente') {
      throw new ConflictException('Este pago ya fue procesado');
    }
    if (this.sandboxMode || !this.accessToken) {
      throw new BadRequestException(
        'Los pagos con tarjeta no estan disponibles: falta configurar MP_ACCESS_TOKEN',
      );
    }

    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    let paymentMethodId =
      typeof body?.payment_method_id === 'string'
        ? body.payment_method_id.trim()
        : '';
    let issuerId: unknown = body?.issuer_id;
    const email =
      typeof body?.payer?.email === 'string' && body.payer.email.trim()
        ? body.payer.email.trim()
        : user.email;
    const installments = Math.max(
      1,
      Math.trunc(Number(body?.installments)) || 1,
    );
    const identification = body?.payer?.identification;

    // Pago con una tarjeta guardada: el token solo lleva el codigo de
    // seguridad; la tarjeta tiene que ser del customer de este usuario.
    const cardId =
      body?.card_id != null && body.card_id !== '' ? textoDe(body.card_id) : '';
    let payer: Record<string, unknown>;
    if (cardId) {
      const customerId = await this.pagosRepository.getMpCustomerId(user.id);
      const tarjeta = customerId
        ? (await this.listarTarjetasMp(customerId)).find(
            (c) => String(c.id) === cardId,
          )
        : undefined;
      if (!customerId || !tarjeta) {
        throw new BadRequestException('La tarjeta guardada no existe');
      }
      paymentMethodId = tarjeta.payment_method?.id ?? '';
      issuerId = tarjeta.issuer?.id;
      payer = { type: 'customer', id: customerId };
    } else {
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
      throw new BadRequestException('Datos de la tarjeta incompletos');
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

    // Misma tarjeta tokenizada + mismo pago = misma clave: un reintento por
    // timeout de red no cobra dos veces.
    const idempotencyKey = createHash('sha256')
      .update(`${pago.id}:${token}`)
      .digest('hex')
      .slice(0, 48);

    let mpPayment: MpPaymentResponse;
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
      mpPayment = (await res.json()) as MpPaymentResponse;
      if (!res.ok || !mpPayment?.id) {
        throw new Error(
          `respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(mpPayment)}`,
        );
      }
    } catch (error) {
      console.error(
        '[pagos] error cobrando con tarjeta en Mercado Pago:',
        error instanceof Error ? error.message : error,
      );
      throw new BadRequestException(
        'No se pudo procesar el pago con la tarjeta. Revisa los datos e intenta nuevamente',
      );
    }

    const actualizado = await this.finalizar(pago, mpPayment);

    // Guardar la tarjeta solo si el comprador lo pidio y el pago se aprobo
    // (asi nunca queda guardada una tarjeta invalida). Si falla, el pago ya
    // esta hecho: no se corta nada, solo no queda guardada.
    let tarjetaGuardada = false;
    if (!cardId && body?.guardar === true && mpPayment.status === 'approved') {
      tarjetaGuardada = await this.guardarTarjeta(user, token);
    }

    let entrada: { token: string; status: string } | null = null;
    if (actualizado.entrada_id) {
      const found = await this.entradasRepository.findById(
        actualizado.entrada_id,
      );
      if (found) entrada = { token: found.token, status: found.status };
    }

    return {
      pago: actualizado,
      entrada,
      mpStatus: mpPayment.status,
      mpStatusDetail: mpPayment.status_detail ?? null,
      tarjetaGuardada,
    };
  }

  // ---------------------------------------------------------------------
  // Tarjetas guardadas. El numero, vencimiento y codigo de seguridad nunca
  // pasan por este backend ni se guardan en la base: viven en la boveda de
  // Mercado Pago (customer + cards). Aca solo se maneja el id del customer y
  // datos no sensibles para mostrar (marca y ultimos 4 digitos). Para pagar
  // con una tarjeta guardada igual se pide el codigo de seguridad.
  // ---------------------------------------------------------------------

  private async mpJson<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T | null> {
    try {
      const res = await fetch(`https://api.mercadopago.com${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
      });
      const data = (await res.json().catch(() => null)) as unknown;
      if (!res.ok) {
        console.error(
          `[pagos] Mercado Pago respondio ${res.status} en ${init.method ?? 'GET'} ${path.split('?')[0]}`,
        );
        return null;
      }
      return (data ?? {}) as T;
    } catch (error) {
      console.error(
        '[pagos] error llamando a Mercado Pago:',
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  }

  private async listarTarjetasMp(customerId: string): Promise<MpCard[]> {
    const data = await this.mpJson<MpCard[]>(
      `/v1/customers/${encodeURIComponent(customerId)}/cards`,
    );
    return Array.isArray(data) ? data : [];
  }

  /** Devuelve el customer del usuario en Mercado Pago, creandolo si hace falta. */
  private async obtenerOCrearCustomer(user: Usuario): Promise<string | null> {
    const guardado = await this.pagosRepository.getMpCustomerId(user.id);
    if (guardado) return guardado;

    const busqueda = await this.mpJson<{ results?: { id: string }[] }>(
      `/v1/customers/search?email=${encodeURIComponent(user.email)}`,
    );
    let customerId = busqueda?.results?.[0]?.id ?? null;
    if (!customerId) {
      const creado = await this.mpJson<{ id?: string }>('/v1/customers', {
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

  private async guardarTarjeta(user: Usuario, token: string): Promise<boolean> {
    try {
      const customerId = await this.obtenerOCrearCustomer(user);
      if (!customerId) return false;
      const card = await this.mpJson<MpCard>(
        `/v1/customers/${encodeURIComponent(customerId)}/cards`,
        { method: 'POST', body: JSON.stringify({ token }) },
      );
      return Boolean(card?.id);
    } catch (error) {
      console.error(
        '[pagos] no se pudo guardar la tarjeta:',
        error instanceof Error ? error.message : error,
      );
      return false;
    }
  }

  async listarTarjetas(user: Usuario) {
    if (this.sandboxMode || !this.accessToken) return { tarjetas: [] };
    const customerId = await this.pagosRepository.getMpCustomerId(user.id);
    if (!customerId) return { tarjetas: [] };
    const cards = await this.listarTarjetasMp(customerId);
    return {
      tarjetas: cards.map((c) => ({
        id: String(c.id),
        ultimos4: c.last_four_digits ?? '',
        marca: c.payment_method?.name ?? c.payment_method?.id ?? 'Tarjeta',
        tipo: c.payment_method?.payment_type_id ?? null,
        logo: c.payment_method?.secure_thumbnail ?? null,
        vencimiento:
          c.expiration_month && c.expiration_year
            ? `${String(c.expiration_month).padStart(2, '0')}/${String(c.expiration_year).slice(-2)}`
            : null,
        codigoLargo: c.security_code?.length ?? 3,
      })),
    };
  }

  async eliminarTarjeta(user: Usuario, cardId: string) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(cardId)) {
      throw new BadRequestException('Tarjeta invalida');
    }
    if (this.sandboxMode || !this.accessToken) {
      throw new NotFoundException('Tarjeta no encontrada');
    }
    const customerId = await this.pagosRepository.getMpCustomerId(user.id);
    if (!customerId) {
      throw new NotFoundException('Tarjeta no encontrada');
    }
    // Solo se borra si la tarjeta esta en el customer de este usuario.
    const cards = await this.listarTarjetasMp(customerId);
    if (!cards.some((c) => String(c.id) === cardId)) {
      throw new NotFoundException('Tarjeta no encontrada');
    }
    const res = await this.mpJson<unknown>(
      `/v1/customers/${encodeURIComponent(customerId)}/cards/${encodeURIComponent(cardId)}`,
      { method: 'DELETE' },
    );
    if (res === null) {
      throw new BadRequestException('No se pudo eliminar la tarjeta');
    }
    return { ok: true };
  }

  async iniciarPago(
    user: Usuario,
    concepto: string,
    referenciaId: string,
    titulo: string,
    precio: number,
    eventoId?: string | null,
  ) {
    if (isAdmin(user)) {
      const monto = Number.isFinite(precio) && precio > 0 ? precio : 0;
      return this.aprobarGratisParaAdmin(
        user,
        concepto,
        referenciaId,
        eventoId,
        monto,
      );
    }
    if (!(precio > 0)) {
      throw new BadRequestException('Este item es gratuito');
    }
    if (
      (concepto === 'catering' || concepto === 'estacionamiento') &&
      user.rol !== 'admin' &&
      user.rol !== 'organizer'
    ) {
      if (!eventoId) {
        throw new ForbiddenException(
          'Primero debés comprar el ticket del evento antes de pagar catering o estacionamiento',
        );
      }
      const entradasUsuario = await this.entradasRepository.list({
        evento_id: eventoId,
        titular_id: user.id,
      });
      const tieneTicket = entradasUsuario.some(
        (e) => e.status === 'valida' || e.status === 'usada',
      );
      if (!tieneTicket) {
        throw new ForbiddenException(
          'Primero debés comprar el ticket del evento antes de pagar catering o estacionamiento',
        );
      }
    }
    // delega al flujo generico
    return this.iniciarGenerico(
      user,
      concepto,
      referenciaId,
      titulo,
      precio,
      eventoId,
    );
  }

  /**
   * Emite acceso aprobado al instante para administradores sin pasar por
   * Mercado Pago, generando el registro de pago aprobado (y la entrada si
   * corresponde) para que el QR sea valido en puerta y billetera.
   */
  private async aprobarGratisParaAdmin(
    user: Usuario,
    concepto: string,
    referenciaId: string,
    eventoId: string | null | undefined,
    precio: number,
  ) {
    const pago = await this.pagosRepository.create({
      concepto,
      referencia_id: referenciaId,
      evento_id: eventoId ?? (concepto === 'evento' ? referenciaId : null),
      usuario_id: user.id,
      monto: precio,
    });
    const mpPayment: MpPayment = {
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

  /**
   * Haber pagado antes no bloquea una compra nueva: cada inicio de pago crea
   * un pago propio (lo ya comprado se ve en la billetera). Lo unico que se
   * hace con el pago anterior es confirmarlo si quedo pendiente pero Mercado
   * Pago ya lo aprobo, para que esa compra no se pierda.
   */
  private async confirmarPendienteAnterior(
    usuarioId: string,
    concepto: string,
    referenciaId: string,
  ): Promise<void> {
    if (this.sandboxMode || !this.accessToken) return;
    const existente = await this.pagosRepository.findLatestByUsuarioYReferencia(
      usuarioId,
      concepto,
      referenciaId,
    );
    if (existente?.estado !== 'pendiente') return;
    const mpPayment = await this.buscarPagoEnMp(existente.id);
    if (mpPayment?.status === 'approved') {
      await this.finalizar(existente, mpPayment);
    }
  }

  private async iniciarGenerico(
    user: Usuario,
    concepto: string,
    referenciaId: string,
    titulo: string,
    precio: number,
    eventoId?: string | null,
  ) {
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
      throw new BadRequestException(
        'Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN',
      );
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

    let data: MpPreference;
    try {
      const res = await fetch(
        'https://api.mercadopago.com/checkout/preferences',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.accessToken}`,
          },
          body: JSON.stringify(preferenceBody),
        },
      );
      data = (await res.json()) as MpPreference;
      if (!res.ok || !data.id) {
        throw new Error(
          `respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`,
        );
      }
    } catch (error) {
      console.error(
        '[pagos] error creando preferencia en Mercado Pago:',
        error instanceof Error ? error.message : error,
      );
      throw new BadRequestException(
        'No se pudo iniciar el pago con Mercado Pago',
      );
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

  /**
   * Checkout de Mercado Pago para pagar un pago pendiente SOLO con el dinero
   * disponible en la cuenta del comprador (sin tarjetas ni efectivo). Es una
   * preferencia aparte de la del QR, con el mismo external_reference, asi la
   * aprobacion se detecta igual (webhook o consulta por referencia).
   */
  async checkoutDineroEnCuenta(user: Usuario, pagoId: string) {
    const pago = await this.pagosRepository.findById(pagoId);
    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }
    if (pago.usuario_id !== user.id) {
      throw new ForbiddenException('No autorizado');
    }
    if (pago.estado !== 'pendiente') {
      throw new ConflictException('Este pago ya fue procesado');
    }
    if (this.sandboxMode || !this.accessToken) {
      throw new BadRequestException(
        'Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN',
      );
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
      // Obliga a iniciar sesion en Mercado Pago y deja como unico medio el
      // dinero en cuenta.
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

    let data: MpPreference;
    try {
      const res = await fetch(
        'https://api.mercadopago.com/checkout/preferences',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.accessToken}`,
          },
          body: JSON.stringify(preferenceBody),
        },
      );
      data = (await res.json()) as MpPreference;
      if (!res.ok || !data.id) {
        throw new Error(
          `respuesta invalida de Mercado Pago (status ${res.status}): ${JSON.stringify(data)}`,
        );
      }
    } catch (error) {
      console.error(
        '[pagos] error creando preferencia de dinero en cuenta:',
        error instanceof Error ? error.message : error,
      );
      throw new BadRequestException(
        'No se pudo iniciar el pago con dinero en cuenta',
      );
    }

    return { pagoId: pago.id, initPoint: this.checkoutUrl(data) };
  }

  async obtenerEstado(user: Usuario, pagoId: string) {
    let pago = await this.pagosRepository.findById(pagoId);
    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }

    const evento = pago.evento_id
      ? await this.eventosRepository.findById(pago.evento_id)
      : null;
    const autorizado =
      pago.usuario_id === user.id ||
      isAdmin(user) ||
      (evento && canManageEvent(user, evento.organizador_id));
    if (!autorizado) {
      throw new ForbiddenException('No autorizado');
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
      } else if (this.accessToken) {
        const mpPayment = await this.buscarPagoEnMp(pago.id);
        if (mpPayment) {
          pago = await this.finalizar(pago, mpPayment);
        }
      }
    }

    let entrada: { token: string; status: string } | null = null;
    if (pago.entrada_id) {
      const found = await this.entradasRepository.findById(pago.entrada_id);
      if (found) entrada = { token: found.token, status: found.status };
    }

    return { pago, entrada };
  }

  /**
   * Cancela una entrada (propia, o ajena si quien pide es admin/organizador
   * del evento) y, si tenia un pago aprobado detras, lo reembolsa: en Mercado
   * Pago real via la API de reembolsos, o localmente en modo sandbox.
   */
  async cancelarEntrada(user: Usuario, token: string) {
    const entrada = await this.entradasRepository.findByToken(token);
    if (!entrada) {
      throw new NotFoundException('Entrada no encontrada');
    }
    const evento = await this.eventosRepository.findById(entrada.evento_id);
    if (!evento) {
      throw new NotFoundException('Evento no encontrado');
    }

    const esTitular = entrada.titular_id === user.id;
    if (
      !esTitular &&
      !isAdmin(user) &&
      !canManageEvent(user, evento.organizador_id)
    ) {
      throw new ForbiddenException('No autorizado');
    }
    if (entrada.status === 'usada') {
      throw new ConflictException('No se puede cancelar una entrada ya usada');
    }
    if (entrada.status === 'cancelada') {
      throw new ConflictException('La entrada ya esta cancelada');
    }

    const pago = await this.pagosRepository.findByEntradaId(entrada.id);

    // Intenta reembolsar en Mercado Pago antes de tocar la base. Si la API de MP
    // lo rechaza (p. ej. falta configuracion/permisos o pago no reembolsable via
    // API), se permite continuar con la cancelacion/reembolso local para poder
    // gestionar la devolucion manualmente en Mercado Pago.
    let mpRefundId: string | null = null;
    let reembolsoMpPendiente = false;
    if (pago && !this.sandboxMode && this.accessToken && pago.mp_payment_id) {
      mpRefundId = await this.reembolsarEnMp(pago.mp_payment_id);
      if (!mpRefundId) {
        reembolsoMpPendiente = true;
        console.warn(
          `[pagos] no se pudo reembolsar en MP el payment ${pago.mp_payment_id}; se continua con reembolso local (manual en MP).`,
        );
      }
    }

    return this.pagosRepository.transaction(async (client) => {
      let entradaActualizada: Entrada;
      try {
        entradaActualizada = await this.entradasRepository.cancelarConClient(
          client,
          entrada.id,
        );
      } catch (error) {
        if (error instanceof Error && error.message === 'ENTRADA_YA_USADA') {
          throw new ConflictException(
            'No se puede cancelar una entrada ya usada',
          );
        }
        throw error;
      }

      let pagoActualizado: Pago | null = null;
      if (pago) {
        const pagoLock = await this.pagosRepository.bloquearAprobadoConClient(
          client,
          pago.id,
        );
        if (pagoLock) {
          pagoActualizado =
            await this.pagosRepository.marcarReembolsadoConClient(
              client,
              pago.id,
              mpRefundId,
            );
        }
      }

      return {
        entrada: { ...entradaActualizada, eventName: evento.nombre },
        pago: pagoActualizado,
        reembolsoMpPendiente,
      };
    });
  }

  /**
   * Cancela un pago aprobado (ticket, catering o estacionamiento) y lo reembolsa.
   * Si el pago corresponde a una entrada de evento, tambien cancela la entrada.
   */
  async cancelarPago(user: Usuario, pagoId: string) {
    const pago = await this.pagosRepository.findById(pagoId);
    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }

    const esTitular = pago.usuario_id === user.id;
    let autorizado = esTitular || isAdmin(user);
    if (!autorizado && pago.evento_id) {
      const evento = await this.eventosRepository.findById(pago.evento_id);
      if (evento && canManageEvent(user, evento.organizador_id)) {
        autorizado = true;
      }
    }
    if (!autorizado) {
      throw new ForbiddenException('No autorizado');
    }

    if (pago.estado === 'reembolsado') {
      throw new ConflictException('El pago ya fue reembolsado');
    }
    if (pago.estado !== 'aprobado') {
      throw new ConflictException('Solo se pueden cancelar pagos aprobados');
    }
    if (pago.usado_at) {
      throw new ConflictException(
        'No se puede cancelar un pago que ya fue utilizado',
      );
    }

    // Si es pago de entrada de evento, reutilizar la logica de cancelacion de entrada.
    if (pago.concepto === 'evento' && pago.entrada_id) {
      const entrada = await this.entradasRepository.findById(pago.entrada_id);
      if (entrada) {
        return this.cancelarEntrada(user, entrada.token);
      }
    }

    let mpRefundId: string | null = null;
    let reembolsoMpPendiente = false;
    if (!this.sandboxMode && this.accessToken && pago.mp_payment_id) {
      mpRefundId = await this.reembolsarEnMp(pago.mp_payment_id);
      if (!mpRefundId) {
        reembolsoMpPendiente = true;
        console.warn(
          `[pagos] no se pudo reembolsar en MP el payment ${pago.mp_payment_id}; se continua con reembolso local (manual en MP).`,
        );
      }
    }

    return this.pagosRepository.transaction(async (client) => {
      const actual = await this.pagosRepository.bloquearAprobadoConClient(
        client,
        pagoId,
      );
      if (!actual) {
        throw new ConflictException(
          'El pago ya no esta disponible para cancelar',
        );
      }
      if (actual.usado_at) {
        throw new ConflictException(
          'No se puede cancelar un pago que ya fue utilizado',
        );
      }
      const pagoReembolsado =
        await this.pagosRepository.marcarReembolsadoConClient(
          client,
          pagoId,
          mpRefundId,
        );
      return { pago: pagoReembolsado, entrada: null, reembolsoMpPendiente };
    });
  }

  private static readonly SAFE_MP_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

  private isValidMpId(id: unknown): id is string | number {
    if (typeof id !== 'string' && typeof id !== 'number') return false;
    return PagosService.SAFE_MP_ID_RE.test(String(id));
  }

  private async reembolsarEnMp(paymentId: string): Promise<string | null> {
    if (!this.isValidMpId(paymentId)) {
      return null;
    }
    try {
      // Clave estable por payment para que reintentos (timeouts/red) no dupliquen el reembolso.
      const idempotencyKey = createHash('sha256')
        .update(`refund:${paymentId}`)
        .digest('hex')
        .slice(0, 48);
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}/refunds`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': idempotencyKey,
          },
        },
      );
      const data = (await res.json().catch(() => null)) as {
        id?: number | string;
        message?: string;
        error?: string;
        cause?: unknown;
      } | null;
      if (!res.ok) {
        console.error(
          `[pagos] error reembolsando en Mercado Pago (payment ${paymentId}, status ${res.status})`,
        );
        return null;
      }
      return data?.id != null ? String(data.id) : 'ok';
    } catch (error) {
      console.error(
        `[pagos] excepcion reembolsando en Mercado Pago (payment ${paymentId}):`,
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  }

  async webhook(
    body: WebhookBody,
    headers: Record<string, string | string[] | undefined> = {},
    query: Record<string, string | string[] | undefined> = {},
  ) {
    // Validacion estricta de firma ANTES de tocar la base de datos para
    // evitar que peticiones falsas inunden webhook_notificaciones.
    if (this.webhookSecret) {
      const valido = this.validarFirma(headers, query);
      if (!valido) {
        throw new UnauthorizedException('Firma de webhook invalida');
      }
    }

    const rawPaymentId =
      body?.data?.id ??
      body?.id ??
      (typeof body?.resource === 'string'
        ? body.resource.split('/').pop()
        : undefined);
    const paymentId = this.isValidMpId(rawPaymentId)
      ? String(rawPaymentId)
      : undefined;
    const tipo =
      typeof (body?.type ?? body?.topic ?? body?.action) === 'string'
        ? String(body?.type ?? body?.topic ?? body?.action).slice(0, 64)
        : undefined;

    // Registrar la notificacion para auditoria antes de procesar.
    await this.webhookNotificacionesRepository.registrar({
      tipo,
      paymentId,
      payload: body,
    });

    // Responder rapido: procesar de forma sincrona pero sin bloquear mas de 22s.
    try {
      await this.procesarWebhook(body, headers, paymentId);
    } catch (err) {
      console.error('[webhook] error procesando notificacion:', err);
    }
    if (paymentId != null) {
      await this.webhookNotificacionesRepository.marcarProcesada(paymentId);
    }
    return { ok: true };
  }

  private async procesarWebhook(
    body: WebhookBody,
    headers: Record<string, string | string[] | undefined>,
    paymentId?: string | number,
  ) {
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

    const pago = await this.pagosRepository.findById(
      mpPayment.external_reference,
    );
    if (!pago) {
      return;
    }

    // Idempotencia: si ya no esta pendiente, no reprocesar.
    if (pago.estado !== 'pendiente') {
      return;
    }

    // Verificar importe, moneda y referencia de forma estricta.
    const montoOk =
      mpPayment.transaction_amount != null &&
      Number(mpPayment.transaction_amount) === Number(pago.monto);
    const monedaOk = mpPayment.currency_id === 'ARS';
    const refOk = mpPayment.external_reference === pago.id;
    if (!montoOk || !monedaOk || !refOk) {
      await this.pagosRepository.marcarRechazado(
        pago.id,
        String(mpPayment.id),
        'Importe o moneda no coinciden',
      );
      return;
    }

    await this.finalizar(pago, mpPayment);
  }

  private validarFirma(
    headers: Record<string, string | string[] | undefined>,
    query: Record<string, string | string[] | undefined>,
  ): boolean {
    const signature = this.headerValue(headers, 'x-signature');
    const requestId = this.headerValue(headers, 'x-request-id');
    if (!signature || !requestId || !this.webhookSecret) return false;

    // El manifiesto HMAC usa el data.id de la query string de la URL del
    // webhook (no el del body): https://mercadopago.com/developers -
    // notifications. Si tiene letras, Mercado Pago lo normaliza a minuscula.
    const rawDataId = this.queryValue(query, 'data.id');
    if (!rawDataId) return false;
    const dataId = /[a-zA-Z]/.test(rawDataId)
      ? rawDataId.toLowerCase()
      : rawDataId;

    const parts = signature
      .split(',')
      .reduce<Record<string, string>>((acc, part) => {
        const [k, v] = part.split('=');
        if (k && v) acc[k.trim()] = v.trim();
        return acc;
      }, {});
    const ts = parts.ts;
    const v1 = parts.v1;
    if (!ts || !v1) return false;

    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const hmac = createHmac('sha256', this.webhookSecret)
      .update(manifest)
      .digest('hex');

    try {
      return timingSafeEqual(Buffer.from(hmac), Buffer.from(v1));
    } catch {
      return false;
    }
  }

  private headerValue(
    headers: Record<string, string | string[] | undefined>,
    name: string,
  ): string | undefined {
    const v = headers[name] ?? headers[name.toLowerCase()];
    if (Array.isArray(v)) return v[0];
    return v;
  }

  private queryValue(
    query: Record<string, string | string[] | undefined>,
    name: string,
  ): string | undefined {
    const v = query[name];
    if (Array.isArray(v)) return v[0];
    return v;
  }

  private async obtenerPagoMp(paymentId: string): Promise<MpPayment | null> {
    if (!this.isValidMpId(paymentId)) return null;
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
        { headers: { Authorization: `Bearer ${this.accessToken}` } },
      );
      if (!res.ok) return null;
      return (await res.json()) as MpPayment;
    } catch {
      return null;
    }
  }

  private async buscarPagoEnMp(pagoId: string): Promise<MpPayment | null> {
    if (!this.isValidMpId(pagoId)) return null;
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(pagoId)}&sort=date_created&criteria=desc`,
        { headers: { Authorization: `Bearer ${this.accessToken}` } },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { results?: MpPayment[] };
      return data.results?.[0] ?? null;
    } catch {
      return null;
    }
  }

  private async finalizar(pago: Pago, mpPayment: MpPayment): Promise<Pago> {
    if (pago.estado !== 'pendiente') return pago;

    // Todo el proceso corre dentro de una sola transaccion, con el pago
    // bloqueado (FOR UPDATE), para que dos notificaciones concurrentes del
    // webhook (Mercado Pago reintenta ante timeouts/errores) no emitan dos
    // entradas para el mismo pago.
    return this.pagosRepository.transaction(async (client) => {
      const actual = await this.pagosRepository.lockPendienteConClient(
        client,
        pago.id,
      );
      if (!actual || actual.estado !== 'pendiente') {
        return actual ?? pago;
      }

      if (mpPayment.status === 'approved') {
        const montoValido =
          mpPayment.transaction_amount != null &&
          Number(mpPayment.transaction_amount) === Number(actual.monto);
        const monedaValida = mpPayment.currency_id === 'ARS';
        const refValida =
          !mpPayment.external_reference ||
          mpPayment.external_reference === actual.id;
        if (!montoValido || !monedaValida || !refValida) {
          const rechazado = await this.pagosRepository.marcarRechazadoConClient(
            client,
            actual.id,
            String(mpPayment.id),
            'Importe, moneda o referencia no coinciden con el pago registrado',
          );
          return rechazado ?? actual;
        }
        try {
          let entradaId: string | null = null;
          if (actual.concepto === 'evento' && actual.evento_id) {
            const entrada = await this.entradasRepository.crearConClient(
              client,
              actual.evento_id,
              actual.usuario_id,
            );
            entradaId = entrada.id;
          }
          const actualizado =
            await this.pagosRepository.marcarAprobadoConClient(
              client,
              actual.id,
              entradaId,
              String(mpPayment.id),
            );
          return actualizado ?? actual;
        } catch (error) {
          const detalle =
            error instanceof Error && error.message === 'AFORO_COMPLETO'
              ? 'El evento alcanzo el aforo luego del pago; contactar soporte'
              : 'No se pudo emitir la entrada luego del pago';
          const actualizado =
            await this.pagosRepository.marcarRechazadoConClient(
              client,
              actual.id,
              String(mpPayment.id),
              detalle,
            );
          return actualizado ?? actual;
        }
      }

      if (['rejected', 'cancelled'].includes(mpPayment.status)) {
        const actualizado = await this.pagosRepository.marcarRechazadoConClient(
          client,
          actual.id,
          String(mpPayment.id),
          'Pago rechazado en Mercado Pago',
        );
        return actualizado ?? actual;
      }

      return actual;
    });
  }
}
