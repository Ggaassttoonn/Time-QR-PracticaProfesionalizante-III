export type EstacionamientoAccion = 'ingreso' | 'egreso';
export declare class ScanQrDto {
    code: string;
    accion?: EstacionamientoAccion;
}
