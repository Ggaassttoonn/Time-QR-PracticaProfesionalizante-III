import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PagosRepository } from './pagos.repository';
import { EventosRepository } from '../eventos/eventos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { Pago, Usuario } from '../common/domain.types';
import { canManageEvent, isAdmin } from '../common/helpers/roles.helper';

type MpPayment = {
  id: number | string;
  status: string;
  external_reference: string | null;
};

@Injectable()
export class PagosService {
  constructor(
    private readonly pagosRepository: PagosRepository,
    private readonly eventosRepository: EventosRepository,
    private readonly entradasRepository: EntradasRepository,
  ) {}

  private get accessToken(): string | undefined {
    return process.env.MP_ACCESS_TOKEN?.trim() || undefined;
  }

  private get sandboxMode(): boolean {
    return !this.accessToken || process.env.MP_MODE === 'sandbox';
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

    const pago = await this.pagosRepository.create({
      evento_id: evento.id,
      usuario_id: user.id,
      monto: precio,
    });

    if (this.sandboxMode) {
      const mpPayment = {
        id: `sandbox-${pago.id}`,
        status: 'approved',
        external_reference: pago.id,
      };
      await this.finalizar(pago, mpPayment);
      await this.pagosRepository.setPreference(pago.id, 'sandbox');
      return {
        pagoId: pago.id,
        initPoint: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
      };
    }

    if (!this.accessToken) {
      throw new BadRequestException(
        'Los pagos no estan disponibles: falta configurar MP_ACCESS_TOKEN',
      );
    }

    const preferenceBody = {
      items: [
        {
          title: evento.nombre,
          quantity: 1,
          unit_price: precio,
          currency_id: 'ARS',
        },
      ],
      payer: {
        name: user.nombre,
        email: user.email,
      },
      external_reference: pago.id,
      back_urls: {
        success: `${this.frontendUrl}/checkout/success?pagoId=${pago.id}`,
        failure: `${this.frontendUrl}/checkout/failure?pagoId=${pago.id}`,
        pending: `${this.frontendUrl}/checkout/pending?pagoId=${pago.id}`,
      },
      auto_return: 'approved',
      ...(this.backendUrl
        ? { notification_url: `${this.backendUrl}/api/pagos/webhook` }
        : {}),
    };

    let data: { id?: string; init_point?: string };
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
      if (!res.ok || !data.init_point) {
        throw new Error('respuesta invalida de Mercado Pago');
      }
    } catch {
      throw new BadRequestException(
        'No se pudo iniciar el pago con Mercado Pago',
      );
    }

    await this.pagosRepository.setPreference(pago.id, data.id ?? '');

    return { pagoId: pago.id, initPoint: data.init_point };
  }

  async obtenerEstado(user: Usuario, pagoId: string) {
    let pago = await this.pagosRepository.findById(pagoId);
    if (!pago) {
      throw new NotFoundException('Pago no encontrado');
    }

    const evento = await this.eventosRepository.findById(pago.evento_id);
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

  async webhook(body: { type?: string; topic?: string; data?: { id?: string } }) {
    const tipo = body?.type ?? body?.topic;
    const paymentId = body?.data?.id;
    if (this.sandboxMode) {
      return { ok: true };
    }
    if (tipo !== 'payment' || !paymentId || !this.accessToken) {
      return { ok: true };
    }

    const mpPayment = await this.obtenerPagoMp(String(paymentId));
    if (!mpPayment?.external_reference) {
      return { ok: true };
    }

    const pago = await this.pagosRepository.findById(
      mpPayment.external_reference,
    );
    if (!pago) {
      return { ok: true };
    }

    await this.finalizar(pago, mpPayment);
    return { ok: true };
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

    if (mpPayment.status === 'approved') {
      try {
        const entrada = await this.entradasRepository.create(
          pago.evento_id,
          pago.usuario_id,
        );
        const actualizado = await this.pagosRepository.marcarAprobado(
          pago.id,
          entrada.id,
          String(mpPayment.id),
        );
        return actualizado ?? pago;
      } catch (error) {
        const detalle =
          error instanceof Error && error.message === 'AFORO_COMPLETO'
            ? 'El evento alcanzo el aforo luego del pago; contactar soporte'
            : 'No se pudo emitir la entrada luego del pago';
        const actualizado = await this.pagosRepository.marcarRechazado(
          pago.id,
          String(mpPayment.id),
          detalle,
        );
        return actualizado ?? pago;
      }
    }

    if (['rejected', 'cancelled'].includes(mpPayment.status)) {
      const actualizado = await this.pagosRepository.marcarRechazado(
        pago.id,
        String(mpPayment.id),
        'Pago rechazado en Mercado Pago',
      );
      return actualizado ?? pago;
    }

    return pago;
  }
}
