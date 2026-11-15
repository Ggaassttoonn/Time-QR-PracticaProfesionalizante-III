import { EstacionamientoEstado, EstacionamientoZona } from '../../common/domain.types';
export declare const ESTACIONAMIENTO_ESTADOS: EstacionamientoEstado[];
export declare class CreateEstacionamientoDto {
    evento_id: string;
    nombre: string;
    lugar: string;
    capacidad: number;
    ocupados?: number;
    precio?: number;
    estado?: EstacionamientoEstado;
    zonas?: EstacionamientoZona[];
}
