// =============================================================================
// ARCHIVO: backend/src/billetera/billetera.service.ts
// FUNCION: Servicio de billetera unificada del participante.
// Reune entradas de eventos, tickets de catering y pases de estacionamiento
// con sus respectivos codigos QR y calcula el saldo de tickets activos.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { PagosRepository } from '../pagos/pagos.repository';
import { EntradasRepository } from '../entradas/entradas.repository';
import { CateringRepository } from '../catering/catering.repository';
import { EstacionamientosRepository } from '../estacionamientos/estacionamientos.repository';
import { QrService } from '../qr/qr.service';
import { Catering, Estacionamiento, Usuario } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';

/** Estados de entrada que ya no son tickets activos (van al historial). */
const ESTADOS_HISTORIAL = ['usada', 'expirada', 'cancelada'];

/**
 * Suma el monto de los tickets activos: excluye los que están en historial
 * (usada, expirada, cancelada). Catering y estacionamiento no tienen estado y
 * solo se incluyen cuando no fueron usados (ya filtrado al armar la lista).
 */
export function saldoDeTicketsActivos(
  items: ReadonlyArray<{ monto: number; status?: string }>,
): number {
  return items
    .filter((item) => !ESTADOS_HISTORIAL.includes(item.status ?? ''))
    .reduce((acc, item) => acc + item.monto, 0);
}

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
    private readonly cateringRepository: CateringRepository,
    private readonly estacionamientosRepository: EstacionamientosRepository,
    private readonly qrService: QrService,
  ) {}

  async obtener(user: Usuario, origin: string) {
    // 1. Dos consultas combinadas con relaciones cargadas (ORM QueryBuilder / JOIN)
    const [pagos, entradasUsuario] = await Promise.all([
      this.pagosRepository.listAprobadosByUsuarioConRelaciones(user.id),
      this.entradasRepository.listConEventoByTitular(user.id),
    ]);

    // 2. Recolectar IDs de catering y estacionamientos para cargarlos en lote (cero N+1)
    const cateringIds = new Set<string>();
    const estacionamientoIds = new Set<string>();
    const estacionamientoEventoIds = new Set<string>();

    for (const pago of pagos) {
      if (!pago.esConsumoDisponibleEnBilletera() || !pago.referencia_id) {
        continue;
      }
      if (pago.concepto === 'catering' && isUuid(pago.referencia_id)) {
        cateringIds.add(pago.referencia_id);
      } else if (pago.concepto === 'estacionamiento') {
        if (isUuid(pago.referencia_id)) {
          estacionamientoIds.add(pago.referencia_id);
        } else if (pago.evento_id) {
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

    const cateringMap = new Map<string, Catering>(
      cateringItems.map((item) => [item.id, item]),
    );
    const estByIdMap = new Map<string, Estacionamiento>(
      estById.map((item) => [item.id, item]),
    );
    const estByEventoMap = new Map<string, Estacionamiento>();
    for (const item of estByEvento) {
      if (item.evento_id && !estByEventoMap.has(item.evento_id)) {
        estByEventoMap.set(item.evento_id, item);
      }
    }

    const entradas: TarjetaEntrada[] = [];
    const catering: TarjetaCatering[] = [];
    const estacionamiento: TarjetaEstacionamiento[] = [];
    const entradasIncluidas = new Set<string>();

    // 3. Los QR se generan en paralelo: cada tarjeta se crea con qrDataUrl vacio
    // y su generacion queda encolada; se espera a todas antes de devolver.
    const qrPendientes: Promise<void>[] = [];
    const conQr = <T extends { url: string; qrDataUrl: string }>(
      tarjeta: T,
    ): T => {
      qrPendientes.push(
        this.qrService.generateDataUrl(tarjeta.url).then((qr) => {
          tarjeta.qrDataUrl = qr;
        }),
      );
      return tarjeta;
    };

    for (const pago of pagos) {
      const monto = pago.getMontoNumerico();

      if (pago.concepto === 'evento' && pago.entrada_id) {
        const entrada = pago.entrada;
        if (!entrada || !entrada.esMostrableEnBilletera()) continue;

        const url = this.qrService.buildEntradaUrl(origin, entrada.token);
        entradasIncluidas.add(entrada.id);
        entradas.push(
          conQr({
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
          }),
        );
        continue;
      }

      if (pago.concepto === 'catering' && pago.referencia_id) {
        if (!isUuid(pago.referencia_id)) continue;
        if (pago.fueUsado()) continue;
        const item = cateringMap.get(pago.referencia_id);
        if (!item) continue;

        const url = this.qrService.buildCateringConsumoUrl(origin, pago.id);
        catering.push(
          conQr({
            pagoId: pago.id,
            referenciaId: item.id,
            nombre: item.nombre,
            categoria: item.categoria,
            monto,
            fecha: pago.created_at,
            url,
            qrDataUrl: '',
          }),
        );
        continue;
      }

      if (pago.concepto === 'estacionamiento' && pago.referencia_id) {
        if (pago.fueUsado()) continue;

        if (isUuid(pago.referencia_id)) {
          const item = estByIdMap.get(pago.referencia_id);
          if (!item) continue;

          const url = this.qrService.buildEstacionamientoConsumoUrl(
            origin,
            pago.id,
          );
          estacionamiento.push(
            conQr({
              pagoId: pago.id,
              referenciaId: item.id,
              nombre: item.nombre,
              lugar: item.lugar,
              monto,
              fecha: pago.created_at,
              url,
              qrDataUrl: '',
            }),
          );
          continue;
        }

        const zona = pago.referencia_id.replace(/^lugar-/, '');
        const nombreLugar = /^lugar\b/i.test(zona) ? zona : `Lugar ${zona}`;
        const lote = pago.evento_id
          ? (estByEventoMap.get(pago.evento_id) ?? null)
          : null;
        const url = this.qrService.buildEstacionamientoLugarUrl(
          origin,
          pago.id,
        );
        estacionamiento.push(
          conQr({
            pagoId: pago.id,
            referenciaId: pago.referencia_id,
            nombre: nombreLugar,
            lugar: lote?.lugar ?? '',
            monto,
            fecha: pago.created_at,
            url,
            qrDataUrl: '',
          }),
        );
      }
    }

    // Incluye entradas gratuitas o emitidas sin pago asociado para que aparezcan en la billetera.
    for (const entrada of entradasUsuario) {
      if (entradasIncluidas.has(entrada.id)) continue;
      if (!entrada.esMostrableEnBilletera()) continue;

      const url = this.qrService.buildEntradaUrl(origin, entrada.token);
      entradas.push(
        conQr({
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
        }),
      );
    }

    await Promise.all(qrPendientes);

    const eventosConTicket = Array.from(
      new Set(
        entradasUsuario
          .filter((e) => e.esMostrableEnBilletera() || e.fueUsada())
          .map((e) => e.evento_id),
      ),
    );

    entradas.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );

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
}
