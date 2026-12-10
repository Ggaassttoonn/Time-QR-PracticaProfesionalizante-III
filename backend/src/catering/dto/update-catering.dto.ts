// =============================================================================
// ARCHIVO: backend/src/catering/dto/update-catering.dto.ts
// FUNCION: DTO de validacion para editar parcialmente un item de catering existente.
// =============================================================================
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
} from 'class-validator';

export class UpdateCateringDto {
  @IsOptional()
  @IsString({ message: 'categoria invalida' })
  categoria?: string;

  @IsOptional()
  @IsString({ message: 'nombre invalido' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'descripcion invalida' })
  descripcion?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'precio debe ser un numero' })
  @Min(0, { message: 'precio debe ser mayor o igual a 0' })
  precio?: number;

  @IsOptional()
  @IsBoolean({ message: 'activo debe ser un booleano' })
  activo?: boolean;

  @IsOptional()
  @IsString({ message: 'imagen_url invalida' })
  imagen_url?: string;
}
