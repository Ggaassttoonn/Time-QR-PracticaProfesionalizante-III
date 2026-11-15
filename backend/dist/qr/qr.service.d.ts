export type QrFormat = 'json' | 'png' | 'svg';
export type QrRenderOptions = {
    width?: number;
    margin?: number;
    dark?: string;
    light?: string;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
};
export type ParsedQrCode = {
    type: 'entrada';
    token: string;
} | {
    type: 'estacionamiento';
    id: string;
} | {
    type: 'estacionamiento-lugar';
    pagoId: string;
} | {
    type: 'estacionamiento-consumo';
    pagoId: string;
} | {
    type: 'catering';
    id: string;
} | {
    type: 'catering-consumo';
    pagoId: string;
} | {
    type: 'qr-login';
    id: string;
    token: string;
};
export declare class QrService {
    private buildOptions;
    generateDataUrl(text: string, options?: QrRenderOptions): Promise<string>;
    generatePngBuffer(text: string, options?: QrRenderOptions): Promise<Buffer>;
    generateSvg(text: string, options?: QrRenderOptions): Promise<string>;
    buildEntradaUrl(origin: string, token: string): string;
    buildEstacionamientoUrl(origin: string, id: string): string;
    buildEstacionamientoLugarUrl(origin: string, pagoId: string): string;
    buildCateringUrl(origin: string, id: string): string;
    buildCateringConsumoUrl(origin: string, pagoId: string): string;
    buildEstacionamientoConsumoUrl(origin: string, pagoId: string): string;
    parseQrCode(raw: string): ParsedQrCode;
}
