import { Injectable } from '@nestjs/common';
import { PagosRepository } from '../pagos/pagos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { EntradasService } from '../entradas/entradas.service';
import { CateringRepository } from '../catering/catering.repository';
import { EstacionamientosRepository } from '../estacionamientos/estacionamientos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario } from '../common/domain.types';

export type TarjetaEntrada = {
  pagoId: string;
  referenciaId: string;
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

    for (const pago of pagos) {
      const monto = Number(pago.monto);

      if (pago.concepto === 'evento' && pago.entrada_id) {
        const entrada = await this.entradasRepository.findById(
          pago.entrada_id,
        );
        if (!entrada || entrada.status === 'cancelada') continue;
        const data = await this.entradasService.generarQr(
          entrada.token,
          origin,
        );
        entradas.push({
          pagoId: pago.id,
          referenciaId: entrada.id,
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
        const item = await this.cateringRepository.findById(
          pago.referencia_id,
        );
        if (!item) continue;
        const url = this.qrService.buildCateringUrl(origin, item.id);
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
        const item = await this.estacionamientosRepository.findById(
          pago.referencia_id,
        );
        if (!item) continue;
        const url = this.qrService.buildEstacionamientoUrl(origin, item.id);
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
      }
    }

    const saldoTotal = pagos.reduce((acc, pago) => acc + Number(pago.monto), 0);

    return {
      saldoTotal,
      tarjetas: { entradas, catering, estacionamiento },
    };
  }
}
