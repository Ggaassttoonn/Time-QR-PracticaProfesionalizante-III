import { Request, Response } from 'express';
import { CateringService } from './catering.service';
import { PagosService } from '../pagos/pagos.service';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { Usuario } from '../common/domain.types';
export declare class CateringController {
    private readonly cateringService;
    private readonly pagosService;
    constructor(cateringService: CateringService, pagosService: PagosService);
    listByEvento(user: Usuario, eventoId: string): Promise<{
        catering: import("../common/domain.types").Catering[];
    }>;
    create(user: Usuario, eventoId: string, dto: CreateCateringDto): Promise<{
        catering: import("../common/domain.types").Catering;
    }>;
    list(user: Usuario, eventoId?: string, categoria?: string): Promise<{
        catering: import("../common/domain.types").Catering[];
    }>;
    getQr(user: Usuario, id: string, format: string | undefined, req: Request, res: Response): Promise<{
        catering: import("../common/domain.types").Catering;
        eventName: string;
        url: string;
        qrDataUrl: string;
        svg: string;
    } | undefined>;
    validarQr(user: Usuario, id: string): Promise<{
        valid: boolean;
        catering: import("../common/domain.types").Catering;
        eventName: string;
        operadorId: string;
        validatedAt: string;
    }>;
    iniciarPago(user: Usuario, id: string): Promise<{
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        gratis: boolean;
    } | {
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        monto?: undefined;
        publicKey?: undefined;
    } | {
        pagoId: string;
        preferenceId: string;
        initPoint: string;
        monto: number;
        publicKey: string | null;
    }>;
    update(user: Usuario, id: string, dto: UpdateCateringDto): Promise<{
        catering: import("../common/domain.types").Catering;
    }>;
    remove(user: Usuario, id: string): Promise<{
        id: string;
    }>;
}
