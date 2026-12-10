// =============================================================================
// ARCHIVO: backend/src/eventos/dto/update-evento.dto.ts
// FUNCION: DTO de validacion para editar parcialmente un evento existente.
// =============================================================================
import {
  IsString,
  IsOptional,
  IsInt,
  IsNumber,
  IsBoolean,
  Min,
  IsISO8601,
} from 'class-validator';

export class UpdateEventoDto {
  @IsOptional()
  @IsString({ message: 'nombre invalido' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'descripcion invalida' })
  descripcion?: string;

  @IsOptional()
  @IsString({ message: 'lugar invalido' })
  lugar?: string;

  @IsOptional()
  @IsString({ message: 'direccion invalida' })
  direccion?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'fecha_hora invalida' })
  fecha_hora?: string;

  @IsOptional()
  @IsInt({ message: 'entradas_disponibles debe ser un entero' })
  @Min(1, { message: 'entradas_disponibles debe ser mayor a 0' })
  entradas_disponibles?: number;

  @IsOptional()
  @IsInt({ message: 'aforo debe ser un entero' })
  @Min(1, { message: 'aforo debe ser mayor a 0' })
  aforo?: number;

  @IsOptional()
  @IsString({ message: 'imagen_url invalida' })
  imagen_url?: string;

  @IsOptional()
  @IsString({ message: 'ticket_imagen_url invalida' })
  ticket_imagen_url?: string;

  @IsOptional()
  @IsNumber({}, { message: 'precio debe ser numerico' })
  @Min(0, { message: 'precio no puede ser negativo' })
  precio?: number;

  // Solo el admin puede habilitar catering/estacionamiento (ver EventosService.update).
  @IsOptional()
  @IsBoolean({ message: 'tiene_catering debe ser booleano' })
  tiene_catering?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'tiene_estacionamiento debe ser booleano' })
  tiene_estacionamiento?: boolean;
}
