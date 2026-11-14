import { Injectable } from '@nestjs/common';
import { PagosRepository } from '../pagos/pagos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { EntradasService } from '../entradas/entradas.service';
import { CateringRepository } from '../catering/catering.repository';
import { EstacionamientosRepository } from '../estacionamientos/estacionamientos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';

export type TarjetaEntrada = {
  pagoId: string;
  referenciaId: string;
  eventoId: string;
  token: string;
  nombre: string;
  monto: number;
  fecha: Date;
  status: string;
  url: string;
  qrDataUrl: string;
};

export type TarjetaCatering = {
  pagoId: string;
  referenciaId: string;
  nombre: string;
  categoria: string;
  monto: number;
  fecha: Date;
  url: string;
  qrDataUrl: string;
};

export type TarjetaEstacionamiento = {
  pagoId: string;
  referenciaId: string;
  nombre: string;
  lugar: string;
  monto: number;
  fecha: Date;
  url: string;
  qrDataUrl: string;
};

@Injectable()
export class BilleteraService {
  constructor(
    private readonly pagosRepository: PagosRepository,
    private readonly entradasRepository: EntradasRepository,
    private readonly entradasService: EntradasService,
    private readonly cateringRepository: CateringRepository,
    private readonly estacionamientosRepository: EstacionamientosRepository,
    private readonly qrService: QrService,
  ) {}

  async obtener(user: Usuario, origin: string) {
    const pagos = await this.pagosRepository.listAprobadosByUsuario(user.id);

    const entradas: TarjetaEntrada[] = [];
    const catering: TarjetaCatering[] = [];
    const estacionamiento: TarjetaEstacionamiento[] = [];
    const entradasIncluidas = new Set<string>();

    for (const pago of pagos) {
      const monto = Number(pago.monto);

      if (pago.concepto === 'evento' && pago.entrada_id) {
        const entrada = await this.entradasRepository.findById(
          pago.entrada_id,
        );
        if (!entrada || entrada.status === 'cancelada' || entrada.status === 'usada' || entrada.status === 'expirada') continue;
        const data = await this.entradasService.generarQr(
          entrada.token,
          origin,
        );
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
        // referencia_id es texto y admite codigos propios: solo los pagos
        // con referencia UUID se pueden resolver a un item de catering.
        if (!isUuid(pago.referencia_id)) continue;
        if (pago.usado_at) continue;
        const item = await this.cateringRepository.findById(
          pago.referencia_id,
        );
        if (!item) continue;
        // QR ligado al pago puntual: al escanearlo el admin/organizador del
        // evento lo marca como usado y desaparece de la billetera.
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
        if (isUuid(pago.referencia_id)) {
          if (pago.usado_at) continue;
          const item = await this.estacionamientosRepository.findById(
            pago.referencia_id,
          );
          if (!item) continue;
          // QR ligado al pago puntual: al escanearlo el admin/organizador del
          // evento lo marca como usado y desaparece de la billetera.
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

        // Lugares individuales alquilados desde el mapa interactivo (ej:
        // "lugar-z9"): no son un estacionamiento con id propio. El QR
        // identifica el pago puntual (no el lote) para poder validarlo una
        // sola vez; una vez escaneado por el staff (usado_at), deja de
        // aparecer aca.
        if (pago.usado_at) continue;
        const zona = pago.referencia_id.replace(/^lugar-/, '');
        const nombreLugar = /^lugar\b/i.test(zona) ? zona : `Lugar ${zona}`;
        const lote = pago.evento_id
          ? (
              await this.estacionamientosRepository.list({
                evento_id: pago.evento_id,
              })
            )[0]
          : null;
        const url = this.qrService.buildEstacionamientoLugarUrl(
          origin,
          pago.id,
        );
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

    // Incluye entradas gratuitas o emitidas sin pago asociado para que aparezcan en la billetera.
    const entradasUsuario = await this.entradasRepository.list({
      titular_id: user.id,
    });
    for (const entrada of entradasUsuario) {
      if (entradasIncluidas.has(entrada.id)) continue;
      if (entrada.status === 'cancelada' || entrada.status === 'usada' || entrada.status === 'expirada') continue;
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

    const eventosConTicket = Array.from(
      new Set(
        entradasUsuario
          .filter((e) => e.status === 'valida' || e.status === 'usada')
          .map((e) => e.evento_id),
      ),
    );

    entradas.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );

    // El saldo solo cuenta los QR vigentes que se muestran en las tarjetas:
    // los pagos ya usados (o de entradas usadas/canceladas) se ignoran.
    const saldoTotal = [...entradas, ...catering, ...estacionamiento].reduce(
      (acc, item) => acc + item.monto,
      0,
    );

    return {
      saldoTotal,
      eventosConTicket,
      tarjetas: { entradas, catering, estacionamiento },
    };
  }
}
