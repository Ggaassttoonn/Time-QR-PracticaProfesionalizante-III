// =============================================================================
// ARCHIVO: backend/src/qr/qr.service.ts
// FUNCION: Servicio central de renderizado (PNG/SVG/DataURL) e interpretacion
// de codigos QR (entradas, catering, estacionamiento y sesiones de QR-login).
// =============================================================================
import { Injectable, BadRequestException } from '@nestjs/common';
import * as QRCode from 'qrcode';

export type QrFormat = 'json' | 'png' | 'svg';

export type QrRenderOptions = {
  width?: number;
  margin?: number;
  dark?: string;
  light?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
};

export type ParsedQrCode =
  | { type: 'entrada'; token: string }
  | { type: 'estacionamiento'; id: string }
  | { type: 'estacionamiento-lugar'; pagoId: string }
  | { type: 'estacionamiento-consumo'; pagoId: string }
  | { type: 'catering'; id: string }
  | { type: 'catering-consumo'; pagoId: string }
  | { type: 'qr-login'; id: string; token: string };

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const DEFAULT_WIDTH = 340;
const DEFAULT_MARGIN = 1;
const DEFAULT_DARK = '#1f4638';
const DEFAULT_LIGHT = '#ffffff';

@Injectable()
export class QrService {
  private buildOptions(options: QrRenderOptions = {}) {
    return {
      width: options.width ?? DEFAULT_WIDTH,
      margin: options.margin ?? DEFAULT_MARGIN,
      errorCorrectionLevel: options.errorCorrectionLevel ?? ('M' as const),
      color: {
        dark: options.dark ?? DEFAULT_DARK,
        light: options.light ?? DEFAULT_LIGHT,
      },
    };
  }

  async generateDataUrl(
    text: string,
    options?: QrRenderOptions,
  ): Promise<string> {
    const clean = (text ?? '').trim();
    if (!clean) {
      throw new BadRequestException('El contenido del QR no puede estar vacio');
    }
    return await QRCode.toDataURL(clean, this.buildOptions(options));
  }

  async generatePngBuffer(
    text: string,
    options?: QrRenderOptions,
  ): Promise<Buffer> {
    const clean = (text ?? '').trim();
    if (!clean) {
      throw new BadRequestException('El contenido del QR no puede estar vacio');
    }
    return await QRCode.toBuffer(clean, {
      ...this.buildOptions(options),
      type: 'png' as const,
    });
  }

  async generateSvg(text: string, options?: QrRenderOptions): Promise<string> {
    const clean = (text ?? '').trim();
    if (!clean) {
      throw new BadRequestException('El contenido del QR no puede estar vacio');
    }
    return await QRCode.toString(clean, {
      ...this.buildOptions(options),
      type: 'svg',
    });
  }

  buildEntradaUrl(origin: string, token: string): string {
    return `${origin.replace(/\/$/, '')}/entrada/${token}`;
  }

  buildEstacionamientoUrl(origin: string, id: string): string {
    return `${origin.replace(/\/$/, '')}/estacionamientos/${id}`;
  }

  /**
   * QR de un lugar individual alquilado (mapa interactivo): identifica el
   * pago puntual, no el lote, para poder validarlo una sola vez y que
   * desaparezca de la billetera de ese comprador especifico.
   */
  buildEstacionamientoLugarUrl(origin: string, pagoId: string): string {
    return `${origin.replace(/\/$/, '')}/estacionamientos/lugares/${pagoId}`;
  }

  buildCateringUrl(origin: string, id: string): string {
    return `${origin.replace(/\/$/, '')}/catering/${id}`;
  }

  /** QR de una compra de catering (pago puntual) para validarla y ocultarla de la billetera. */
  buildCateringConsumoUrl(origin: string, pagoId: string): string {
    return `${origin.replace(/\/$/, '')}/catering/pagos/${pagoId}`;
  }

  /** QR de una compra de estacionamiento (pago puntual) para validarla y ocultarla de la billetera. */
  buildEstacionamientoConsumoUrl(origin: string, pagoId: string): string {
    return `${origin.replace(/\/$/, '')}/estacionamientos/pagos/${pagoId}`;
  }

  /**
   * Extrae el tipo y el identificador de cualquier codigo QR escaneado:
   * - UUID directo -> entrada
   * - entrada:<uuid> o URL /entrada/:token -> entrada
   * - estacionamiento:<uuid> o URL /estacionamientos/:id -> estacionamiento
   * - catering:<uuid> o URL /catering/:id -> catering
   * - URL /api/qr-login/:id/approve?token=... -> qr-login
   */
  parseQrCode(raw: string): ParsedQrCode {
    const clean = (raw ?? '').trim();
    if (!clean) {
      throw new BadRequestException('Formato de codigo QR invalido');
    }

    if (UUID_V4_REGEX.test(clean)) {
      return { type: 'entrada', token: clean.toLowerCase() };
    }

    const prefixMatch = clean.match(
      /^(entrada|estacionamiento|catering):([0-9a-f-]{36})$/i,
    );
    if (prefixMatch && UUID_V4_REGEX.test(prefixMatch[2])) {
      const kind = prefixMatch[1].toLowerCase();
      const uuid = prefixMatch[2].toLowerCase();
      if (kind === 'entrada') {
        return { type: 'entrada', token: uuid };
      }
      if (kind === 'estacionamiento') {
        return { type: 'estacionamiento', id: uuid };
      }
      return { type: 'catering', id: uuid };
    }

    const qrLoginPathMatch = clean.match(
      /\/qr-login\/([0-9a-f-]{36})\/approve/i,
    );
    if (qrLoginPathMatch && UUID_V4_REGEX.test(qrLoginPathMatch[1])) {
      // Formato actual: #token=... (fragmento). Se acepta ?token= por compatibilidad.
      const tokenMatch = clean.match(/[?#&]token=([0-9a-f-]{36})/i);
      if (tokenMatch && UUID_V4_REGEX.test(tokenMatch[1])) {
        return {
          type: 'qr-login',
          id: qrLoginPathMatch[1].toLowerCase(),
          token: tokenMatch[1].toLowerCase(),
        };
      }
    }

    const entradaUrlMatch = clean.match(
      /\/entrada\/([0-9a-f-]{36})(?:\/|\?|$)/i,
    );
    if (entradaUrlMatch && UUID_V4_REGEX.test(entradaUrlMatch[1])) {
      return { type: 'entrada', token: entradaUrlMatch[1].toLowerCase() };
    }

    const estLugarUrlMatch = clean.match(
      /\/estacionamientos\/lugares\/([0-9a-f-]{36})(?:\/|\?|$)/i,
    );
    if (estLugarUrlMatch && UUID_V4_REGEX.test(estLugarUrlMatch[1])) {
      return {
        type: 'estacionamiento-lugar',
        pagoId: estLugarUrlMatch[1].toLowerCase(),
      };
    }

    const estConsumoUrlMatch = clean.match(
      /\/estacionamientos\/pagos\/([0-9a-f-]{36})(?:\/|\?|$)/i,
    );
    if (estConsumoUrlMatch && UUID_V4_REGEX.test(estConsumoUrlMatch[1])) {
      return {
        type: 'estacionamiento-consumo',
        pagoId: estConsumoUrlMatch[1].toLowerCase(),
      };
    }

    const estUrlMatch = clean.match(
      /\/estacionamientos?\/([0-9a-f-]{36})(?:\/|\?|$)/i,
    );
    if (estUrlMatch && UUID_V4_REGEX.test(estUrlMatch[1])) {
      return { type: 'estacionamiento', id: estUrlMatch[1].toLowerCase() };
    }

    const catConsumoUrlMatch = clean.match(
      /\/catering\/pagos\/([0-9a-f-]{36})(?:\/|\?|$)/i,
    );
    if (catConsumoUrlMatch && UUID_V4_REGEX.test(catConsumoUrlMatch[1])) {
      return {
        type: 'catering-consumo',
        pagoId: catConsumoUrlMatch[1].toLowerCase(),
      };
    }

    const catUrlMatch = clean.match(/\/catering\/([0-9a-f-]{36})(?:\/|\?|$)/i);
    if (catUrlMatch && UUID_V4_REGEX.test(catUrlMatch[1])) {
      return { type: 'catering', id: catUrlMatch[1].toLowerCase() };
    }

    throw new BadRequestException('Formato de codigo QR invalido');
  }
}
