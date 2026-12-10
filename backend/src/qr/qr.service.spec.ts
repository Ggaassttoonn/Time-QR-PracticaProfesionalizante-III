// =============================================================================
// ARCHIVO: backend/src/qr/qr.service.spec.ts
// FUNCION: Pruebas unitarias de QrService (generacion PNG/SVG y parseo de QR).
// =============================================================================
/// <reference types="jest" />
import { BadRequestException } from '@nestjs/common';
import { QrService } from './qr.service';

const SAMPLE_UUID = '11111111-1111-4111-8111-111111111111';
const SAMPLE_UUID_2 = '22222222-2222-4222-8222-222222222222';

describe('QrService', () => {
  let service: QrService;

  beforeEach(() => {
    service = new QrService();
  });

  describe('generateDataUrl', () => {
    it('genera un DataURL PNG valido en base64', async () => {
      const dataUrl = await service.generateDataUrl(
        `http://localhost:5173/entrada/${SAMPLE_UUID}`,
      );

      expect(dataUrl).toMatch(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/);
    });

    it('lanza BadRequestException si el texto esta vacio', async () => {
      await expect(service.generateDataUrl('   ')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('generatePngBuffer', () => {
    it('genera un Buffer PNG con cabecera PNG valida', async () => {
      const buffer = await service.generatePngBuffer(
        `http://localhost:5173/entrada/${SAMPLE_UUID}`,
      );

      expect(Buffer.isBuffer(buffer)).toBe(true);
      expect(buffer.subarray(0, 4).toString('hex')).toBe('89504e47');
    });

    it('lanza BadRequestException si el texto esta vacio', async () => {
      await expect(service.generatePngBuffer('')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('generateSvg', () => {
    it('genera un documento SVG valido', async () => {
      const svg = await service.generateSvg(
        `http://localhost:5173/entrada/${SAMPLE_UUID}`,
      );

      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
    });

    it('lanza BadRequestException si el texto esta vacio', async () => {
      await expect(service.generateSvg('')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('constructores de URL', () => {
    it('arma URLs de entrada, estacionamiento y catering sin doble barra', () => {
      expect(
        service.buildEntradaUrl('http://localhost:3000/', SAMPLE_UUID),
      ).toBe(`http://localhost:3000/entrada/${SAMPLE_UUID}`);
      expect(
        service.buildEstacionamientoUrl('http://localhost:3000', SAMPLE_UUID),
      ).toBe(`http://localhost:3000/estacionamientos/${SAMPLE_UUID}`);
      expect(
        service.buildCateringUrl('http://localhost:3000/', SAMPLE_UUID),
      ).toBe(`http://localhost:3000/catering/${SAMPLE_UUID}`);
    });
  });

  describe('parseQrCode', () => {
    it('detecta un UUID v4 directo como token de entrada', () => {
      expect(service.parseQrCode(SAMPLE_UUID.toUpperCase())).toEqual({
        type: 'entrada',
        token: SAMPLE_UUID,
      });
    });

    it('detecta una URL completa o relativa de entrada', () => {
      expect(
        service.parseQrCode(`https://timeqr.app/entrada/${SAMPLE_UUID}`),
      ).toEqual({
        type: 'entrada',
        token: SAMPLE_UUID,
      });
      expect(service.parseQrCode(`/entrada/${SAMPLE_UUID}`)).toEqual({
        type: 'entrada',
        token: SAMPLE_UUID,
      });
    });

    it('detecta prefijos entrada:, estacionamiento: y catering:', () => {
      expect(service.parseQrCode(`entrada:${SAMPLE_UUID}`)).toEqual({
        type: 'entrada',
        token: SAMPLE_UUID,
      });
      expect(service.parseQrCode(`estacionamiento:${SAMPLE_UUID}`)).toEqual({
        type: 'estacionamiento',
        id: SAMPLE_UUID,
      });
      expect(service.parseQrCode(`catering:${SAMPLE_UUID}`)).toEqual({
        type: 'catering',
        id: SAMPLE_UUID,
      });
    });

    it('detecta URLs de estacionamientos y catering', () => {
      expect(
        service.parseQrCode(
          `http://localhost:3000/estacionamientos/${SAMPLE_UUID}`,
        ),
      ).toEqual({
        type: 'estacionamiento',
        id: SAMPLE_UUID,
      });
      expect(
        service.parseQrCode(`http://localhost:3000/catering/${SAMPLE_UUID}`),
      ).toEqual({
        type: 'catering',
        id: SAMPLE_UUID,
      });
    });

    it('detecta una URL de aprobacion de qr-login con el token en el fragmento', () => {
      expect(
        service.parseQrCode(
          `http://localhost:3000/api/qr-login/${SAMPLE_UUID}/approve#token=${SAMPLE_UUID_2}`,
        ),
      ).toEqual({
        type: 'qr-login',
        id: SAMPLE_UUID,
        token: SAMPLE_UUID_2,
      });
    });

    it('detecta una URL de aprobacion de qr-login con su token', () => {
      expect(
        service.parseQrCode(
          `http://localhost:3000/api/qr-login/${SAMPLE_UUID}/approve?token=${SAMPLE_UUID_2}`,
        ),
      ).toEqual({
        type: 'qr-login',
        id: SAMPLE_UUID,
        token: SAMPLE_UUID_2,
      });
    });

    it('lanza BadRequestException ante codigos invalidos o vacios', () => {
      expect(() => service.parseQrCode('')).toThrow(BadRequestException);
      expect(() => service.parseQrCode('no-es-un-qr-valido')).toThrow(
        BadRequestException,
      );
      expect(() =>
        service.parseQrCode('http://localhost:3000/entrada/no-es-uuid'),
      ).toThrow(BadRequestException);
    });
  });
});
