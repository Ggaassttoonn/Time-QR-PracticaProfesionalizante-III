import { Request } from 'express';
import { BilleteraService } from './billetera.service';
import { Usuario } from '../common/domain.types';
export declare class BilleteraController {
    private readonly billeteraService;
    constructor(billeteraService: BilleteraService);
    obtener(user: Usuario, req: Request): Promise<{
        saldoTotal: number;
        eventosConTicket: string[];
        tarjetas: {
            entradas: import("./billetera.service").TarjetaEntrada[];
            catering: import("./billetera.service").TarjetaCatering[];
            estacionamiento: import("./billetera.service").TarjetaEstacionamiento[];
        };
    }>;
}
