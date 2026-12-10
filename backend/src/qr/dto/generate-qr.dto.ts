// =============================================================================
// ARCHIVO: backend/src/qr/dto/generate-qr.dto.ts
// FUNCION: DTO de validacion para solicitar la generacion de una imagen QR.
// =============================================================================
import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateQrDto {
  @IsString({ message: 'texto QR invalido' })
  @IsNotEmpty({ message: 'texto QR requerido' })
  @MaxLength(1000, { message: 'texto QR demasiado largo' })
  text: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'width debe ser un entero' })
  @Min(64, { message: 'width minimo es 64' })
  @Max(1024, { message: 'width maximo es 1024' })
  width?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'margin debe ser un entero' })
  @Min(0, { message: 'margin minimo es 0' })
  @Max(10, { message: 'margin maximo es 10' })
  margin?: number;

  @IsOptional()
  @IsString({ message: 'color dark invalido' })
  dark?: string;

  @IsOptional()
  @IsString({ message: 'color light invalido' })
  light?: string;
}
