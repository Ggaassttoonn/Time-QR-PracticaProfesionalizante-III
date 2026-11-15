import { EstacionamientosRepository } from './estacionamientos.repository';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';
export declare class EstacionamientosService {
    private readonly estacionamientosRepository;
    private readonly eventosRepository;
    private readonly qrService;
    constructor(estacionamientosRepository: EstacionamientosRepository, eventosRepository: EventosRepository, qrService?: QrService);
    list(estado?: EstacionamientoEstado, search?: string, eventoId?: string): Promise<import("../common/domain.types").Estacionamiento[]>;
    listByEvento(user: Usuario, eventoId: string): Promise<import("../common/domain.types").Estacionamiento[]>;
    private getEventoParaGestion;
    getById(id: string): Promise<import("../common/domain.types").Estacionamiento>;
    create(user: Usuario, dto: CreateEstacionamientoDto): Promise<import("../common/domain.types").Estacionamiento>;
    update(user: Usuario, id: string, dto: UpdateEstacionamientoDto): Promise<import("../common/domain.types").Estacionamiento>;
    remove(user: Usuario, id: string): Promise<{
        id: string;
    }>;
    getQr(id: string, origin: string): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
        libres: number;
        url: string;
        qrDataUrl: string;
        svg: string;
    }>;
    getQrBuffer(id: string, origin: string): Promise<Buffer>;
    validarQr(user: Usuario, id: string, accion?: 'ingreso' | 'egreso'): Promise<{
        estacionamiento: import("../common/domain.types").Estacionamiento;
        accion: "ingreso";
        libres: number;
    } | {
        estacionamiento: import("../common/domain.types").Estacionamiento;
        accion: "egreso";
        libres: number;
    }>;
}
