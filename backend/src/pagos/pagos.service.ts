import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PagosRepository } from './pagos.repository';
import { WebhookNotificacionesRepository } from './webhook-notificaciones.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
// (catering/estacionamientos se resuelven en los controllers para evitar deps circulares)
import { Entrada, Pago, Usuario } from '../common/domain.types';
import { canManageEvent, isAdmin } from '../common/helpers/roles.helper';

type MpPayment = {
  id: number | string;
  status: string;
  external_reference: string | null;
  transaction_amount?: number;
  currency_id?: string;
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
    if (!(precio > 0)) {
      throw new BadRequestException(
        'Este evento es gratuito, pedi la entrada directamente',
      );
    }

    // Si ya tiene un pago aprobado o pendiente (que acabe de aprobarse en MP) para este evento,
    // reutilizarlo en vez de cobrar de nuevo.
    const existente = await this.pagosRepository.findLatestByUsuarioYReferencia(
      user.id,
      'evento',
      evento.id,
    );
    if (existente) {
      if (existente.estado === 'pendiente' && !this.sandboxMode && this.accessToken) {
        const mpPayment = await this.buscarPagoEnMp(existente.id);
        if (mpPayment && mpPayment.status === 'approved') {
          const finalizado = await this.finalizar(existente, mpPayment);
          const entrada = finalizado.entrada_id
            ? await this.entradasRepository.findById(finalizado.entrada_id)
            : null;
          return {
            pagoId: finalizado.id,
            yaPagado: true,
            estado: finalizado.estado,
            entrada: entrada ? { token: entrada.token, status: entrada.status } : null,
            initPoint: `${this.frontendUrl}/checkout/success?pagoId=${finalizado.id}`,
          };
        }
      } else if (existente.estado === 'aprobado') {
        const entrada = existente.entrada_id
          ? await this.entradasRepository.findById(existente.entrada_id)
          : null;
        return {
          pagoId: existente.id,
          yaPagado: true,
          estado: existente.estado,
          entrada: entrada ? { token: entrada.token, status: entrada.status } : null,
          initPoint: `${this.frontendUrl}/checkout/success?pagoId=${existente.id}`,
        };
      }
    }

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

    let data: { id?: string; init_point?: string; sandbox_init_point?: string };
    try {
      const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify(preferenceBody),
      });
      data = await res.json();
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
    };
  }

  async iniciarPago(
    user: Usuario,
    concepto: string,
    referenciaId: string,
    titulo: string,
    precio: number,
    eventoId?: string | null,
  ) {
    if (!(precio > 0)) {
      throw new BadRequestException('Este item es gratuito');
    }
    // delega al flujo generico
    return this.iniciarGenerico(user, concepto, referenciaId, titulo, precio, eventoId);
  }

  private async iniciarGenerico(
    user: Usuario,
    concepto: string,
    referenciaId: string,
    titulo: string,
    precio: number,
    eventoId?: string | null,
  ) {
    const existente = await this.pagosRepository.findLatestByUsuarioYReferencia(
      user.id,
      concepto,
      referenciaId,
    );
    if (existente) {
      if (existente.estado === 'pendiente' && !this.sandboxMode && this.accessToken) {
        const mpPayment = await this.buscarPagoEnMp(existente.id);
        if (mpPayment && mpPayment.status === 'approved') {
          const finalizado = await this.finalizar(existente, mpPayment);
          return {
            pagoId: finalizado.id,
            yaPagado: true,
            estado: finalizado.estado,
            initPoint: `${this.frontendUrl}/checkout/success?pagoId=${finalizado.id}`,
          };
        }
      } else if (existente.estado === 'aprobado') {
        return {
          pagoId: existente.id,
          yaPagado: true,
          estado: existente.estado,
          initPoint: `${this.frontendUrl}/checkout/success?pagoId=${existente.id}`,
        };
      }
    }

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
      items: [{ title: titulo, quantity: 1, unit_price: precio, currency_id: 'ARS' }],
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

    let data: { id?: string; init_point?: string; sandbox_init_point?: string };
    try {
      const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify(preferenceBody),
      });
      data = await res.json();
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
      throw new BadRequestException('No se pudo iniciar el pago con Mercado Pago');
    }

    await this.pagosRepository.setPreference(pago.id, data.id ?? '');
    return {
      pagoId: pago.id,
      preferenceId: data.id ?? '',
      initPoint: this.checkoutUrl(data),
    };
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

    // El reembolso real contra Mercado Pago se hace ANTES de tocar la base,
    // para no marcar nada como reembolsado si la API de MP lo rechaza.
    let mpRefundId: string | null = null;
    if (pago && !this.sandboxMode && this.accessToken && pago.mp_payment_id) {
      mpRefundId = await this.reembolsarEnMp(pago.mp_payment_id);
      if (!mpRefundId) {
        throw new BadRequestException(
          'No se pudo procesar el reembolso en Mercado Pago; intenta nuevamente',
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
        const pagoLock = await client.query<Pago>(
          `SELECT * FROM pagos WHERE id = $1 AND estado = 'aprobado' FOR UPDATE`,
          [pago.id],
        );
        if (pagoLock.rows[0]) {
          const result = await client.query<Pago>(
            `UPDATE pagos
             SET estado = 'reembolsado', mp_refund_id = $1, reembolsado_at = NOW()
             WHERE id = $2
             RETURNING *`,
            [mpRefundId, pago.id],
          );
          pagoActualizado = result.rows[0];
        }
      }

      return {
        entrada: { ...entradaActualizada, eventName: evento.nombre },
        pago: pagoActualizado,
      };
    });
  }

  private async reembolsarEnMp(paymentId: string): Promise<string | null> {
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}/refunds`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { id?: number | string };
      return data.id != null ? String(data.id) : 'ok';
    } catch {
      return null;
    }
  }

  async webhook(
    body: any,
    headers: Record<string, string | string[] | undefined> = {},
    query: Record<string, string | string[] | undefined> = {},
  ) {
    const paymentId =
      body?.data?.id ??
      body?.id ??
      (typeof body?.resource === 'string'
        ? body.resource.split('/').pop()
        : undefined);
    const tipo = body?.type ?? body?.topic ?? body?.action;

    // Registrar la notificacion para no perderla, antes de procesar.
    await this.webhookNotificacionesRepository.registrar({
      tipo,
      paymentId: paymentId != null ? String(paymentId) : undefined,
      payload: body,
    });

    // Validacion estricta de firma si hay secreto configurado.
    if (this.webhookSecret) {
      const valido = this.validarFirma(headers, query);
      if (!valido) {
        throw new UnauthorizedException('Firma de webhook invalida');
      }
    }

    // Responder rapido: procesar de forma sincrona pero sin bloquear mas de 22s.
    try {
      await this.procesarWebhook(body, headers, paymentId, tipo);
    } catch (err) {
      console.error('[webhook] error procesando notificacion:', err);
    }
    if (paymentId != null) {
      await this.webhookNotificacionesRepository.marcarProcesada(String(paymentId));
    }
    return { ok: true };
  }

  private async procesarWebhook(
    body: any,
    headers: Record<string, string | string[] | undefined>,
    paymentId?: string | number,
    tipo?: string,
  ) {
    console.log('[webhook] notificacion recibida:', JSON.stringify(body));

    if (this.sandboxMode) {
      return;
    }

    if (!paymentId) {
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

    // Idempotencia: si ya no esta pendiente, no reprocesar.
    if (pago.estado !== 'pendiente') {
      return;
    }

    // Verificar importe y moneda.
    const montoOk =
      mpPayment.transaction_amount == null ||
      Number(mpPayment.transaction_amount) === Number(pago.monto);
    const monedaOk =
      mpPayment.currency_id == null || mpPayment.currency_id === 'ARS';
    if (!montoOk || !monedaOk) {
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

    const parts = signature.split(',').reduce<Record<string, string>>(
      (acc, part) => {
        const [k, v] = part.split('=');
        if (k && v) acc[k.trim()] = v.trim();
        return acc;
      },
      {},
    );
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
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/${paymentId}`,
        { headers: { Authorization: `Bearer ${this.accessToken}` } },
      );
      if (!res.ok) return null;
      return (await res.json()) as MpPayment;
    } catch {
      return null;
    }
  }

  private async buscarPagoEnMp(pagoId: string): Promise<MpPayment | null> {
    try {
      const res = await fetch(
        `https://api.mercadopago.com/v1/payments/search?external_reference=${pagoId}&sort=date_created&criteria=desc`,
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
          const actualizado = await this.pagosRepository.marcarAprobadoConClient(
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
          const actualizado = await this.pagosRepository.marcarRechazadoConClient(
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
