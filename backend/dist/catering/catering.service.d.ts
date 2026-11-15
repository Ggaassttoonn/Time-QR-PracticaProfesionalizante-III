import { CateringRepository } from './catering.repository';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { EventosRepository } from '../eventos/eventos.repository';
import { QrService } from '../qr/qr.service';
import { Usuario } from '../common/domain.types';
export declare class CateringService {
    private readonly cateringRepository;
    private readonly eventosRepository;
    private readonly qrService;
    constructor(cateringRepository: CateringRepository, eventosRepository: EventosRepository, qrService?: QrService);
    listByEvento(user: Usuario, eventoId: string): Promise<import("../common/domain.types").Catering[]>;
    list(user: Usuario, eventoId?: string, categoria?: string): Promise<import("../common/domain.types").Catering[]>;
    create(user: Usuario, eventoId: string, dto: CreateCateringDto): Promise<import("../common/domain.types").Catering>;
    update(user: Usuario, id: string, dto: UpdateCateringDto): Promise<import("../common/domain.types").Catering>;
    remove(user: Usuario, id: string): Promise<{
        id: string;
    }>;
    getById(user: Usuario, id: string): Promise<{
        catering: import("../common/domain.types").Catering;
        evento: import("../common/domain.types").Evento;
    }>;
    getQr(user: Usuario, id: string, origin: string): Promise<{
        catering: import("../common/domain.types").Catering;
        eventName: string;
        url: string;
        qrDataUrl: string;
        svg: string;
    }>;
    getQrBuffer(user: Usuario, id: string, origin: string): Promise<Buffer>;
    validarQr(user: Usuario, id: string): Promise<{
        valid: boolean;
        catering: import("../common/domain.types").Catering;
        eventName: string;
        operadorId: string;
        validatedAt: string;
    }>;
    private getEventoVisible;
    private getEventoParaGestion;
}
