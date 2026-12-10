// =============================================================================
// ARCHIVO: backend/src/types/qrcode.d.ts
// FUNCION: Declaraciones de tipos TypeScript para la libreria "qrcode"
// (toDataURL, toBuffer y toString con opciones de formato, tamano y color).
// =============================================================================
declare module 'qrcode' {
  export type QRCodeErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

  export interface QRCodeColor {
    dark?: string;
    light?: string;
  }

  export interface QRCodeRenderOptions {
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel;
    margin?: number;
    width?: number;
    color?: QRCodeColor;
  }

  export interface QRCodeToStringOptions extends QRCodeRenderOptions {
    type?: 'svg' | 'utf8' | 'terminal';
  }

  export interface QRCodeToBufferOptions extends QRCodeRenderOptions {
    type?: 'png';
  }

  export function toDataURL(
    text: string,
    options?: QRCodeRenderOptions,
  ): Promise<string>;

  export function toBuffer(
    text: string,
    options?: QRCodeToBufferOptions,
  ): Promise<Buffer>;

  export function toString(
    text: string,
    options?: QRCodeToStringOptions,
  ): Promise<string>;
}
