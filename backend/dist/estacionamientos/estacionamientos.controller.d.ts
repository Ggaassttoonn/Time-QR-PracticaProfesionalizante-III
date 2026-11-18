import { Request, Response } from 'express';
import { EstacionamientosService } from './estacionamientos.service';
import { PagosService } from '../pagos/pagos.service';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { Usuario } from '../common/domain.types';
export declare class EstacionamientosController {
    private readonly estacionamientosService;
    private readonly pagosService;
    constructor(estacionamientosService: EstacionamientosService, pagosService: PagosService);
    list(estado?: string, search?: string, eventoId?: string): Promise<{
        estacionamientos: import("../common/domain.types").Estacionamiento[];
    }>;
    listByEvento(user: Usuario, eventoId: string): Promise<{
        estacionamientos: import("../common/domain.types").Estacionamiento[];
    }>;
    getById(id: string): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
    }>;
    getQr(id: string, format: string | undefined, req: Request, res: Response): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
        libres: number;
        url: string;
        qrDataUrl: string;
        svg: string;
    } | undefined>;
    validarQr(user: Usuario, id: string, body?: {
        accion?: string;
    }): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
        accion: "ingreso";
        libres: number;
    } | {
        estacionamiento: import("../common/domain.types").Estacionamiento;
        accion: "egreso";
        libres: number;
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
    iniciarPagoLugar(user: Usuario, id: string, body: {
        precio?: number;
        estacionamientoId?: string;
        eventoId?: string;
        nombre?: string;
    }): Promise<{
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
    create(user: Usuario, dto: CreateEstacionamientoDto): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
    }>;
    update(user: Usuario, id: string, dto: UpdateEstacionamientoDto): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
    }>;
    remove(user: Usuario, id: string): Promise<{
        id: string;
    }>;
}
