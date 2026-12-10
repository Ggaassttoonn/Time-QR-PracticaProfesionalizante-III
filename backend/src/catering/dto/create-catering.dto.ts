// =============================================================================
// ARCHIVO: backend/src/catering/dto/create-catering.dto.ts
// FUNCION: DTO de validacion para agregar un item al menu de catering de un evento.
// =============================================================================
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
} from 'class-validator';

export class CreateCateringDto {
  @IsString({ message: 'categoria invalida' })
  categoria: string;

  @IsString({ message: 'nombre invalido' })
  nombre: string;

  @IsOptional()
  @IsString({ message: 'descripcion invalida' })
  descripcion?: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'precio debe ser un numero' })
  @Min(0, { message: 'precio debe ser mayor o igual a 0' })
  precio: number;

  @IsOptional()
  @IsBoolean({ message: 'activo debe ser un booleano' })
  activo?: boolean;

  @IsOptional()
  @IsString({ message: 'imagen_url invalida' })
  imagen_url?: string;
}
