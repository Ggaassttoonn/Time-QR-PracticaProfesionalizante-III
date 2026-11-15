import { EstacionamientoEstado, EstacionamientoZona } from '../../common/domain.types';
export declare class UpdateEstacionamientoDto {
    evento_id?: string;
    nombre?: string;
    lugar?: string;
    capacidad?: number;
    ocupados?: number;
    precio?: number;
    estado?: EstacionamientoEstado;
    zonas?: EstacionamientoZona[];
}
