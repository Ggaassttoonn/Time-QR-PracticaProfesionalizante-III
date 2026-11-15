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
export declare class BilleteraService {
    private readonly pagosRepository;
    private readonly entradasRepository;
    private readonly entradasService;
    private readonly cateringRepository;
    private readonly estacionamientosRepository;
    private readonly qrService;
    constructor(pagosRepository: PagosRepository, entradasRepository: EntradasRepository, entradasService: EntradasService, cateringRepository: CateringRepository, estacionamientosRepository: EstacionamientosRepository, qrService: QrService);
    obtener(user: Usuario, origin: string): Promise<{
        saldoTotal: number;
        eventosConTicket: string[];
        tarjetas: {
            entradas: TarjetaEntrada[];
            catering: TarjetaCatering[];
            estacionamiento: TarjetaEstacionamiento[];
        };
    }>;
}
