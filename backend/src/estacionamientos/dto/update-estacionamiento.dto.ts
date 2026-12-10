// =============================================================================
// ARCHIVO: backend/src/estacionamientos/dto/update-estacionamiento.dto.ts
// FUNCION: DTO de validacion para actualizar parcialmente un estacionamiento.
// =============================================================================
import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsInt,
  IsUUID,
  Min,
  IsNumber,
  IsIn,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ESTACIONAMIENTO_ESTADOS } from './create-estacionamiento.dto';
import {
  EstacionamientoEstado,
  EstacionamientoZona,
} from '../../common/domain.types';

export class UpdateEstacionamientoDto {
  @IsOptional()
  @IsUUID('4', { message: 'evento_id invalido' })
  evento_id?: string;

  @IsOptional()
  @IsString({ message: 'nombre invalido' })
  @IsNotEmpty({ message: 'nombre invalido' })
  @MaxLength(120, { message: 'nombre invalido' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'lugar invalido' })
  @IsNotEmpty({ message: 'lugar invalido' })
  @MaxLength(200, { message: 'lugar invalido' })
  lugar?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'capacidad debe ser un entero mayor a 0' })
  @Min(1, { message: 'capacidad debe ser un entero mayor a 0' })
  capacidad?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'ocupados debe ser un entero mayor o igual a 0' })
  @Min(0, { message: 'ocupados debe ser un entero mayor o igual a 0' })
  ocupados?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'precio debe ser un numero' })
  @Min(0, { message: 'precio debe ser mayor o igual a 0' })
  precio?: number;

  @IsOptional()
  @IsIn(ESTACIONAMIENTO_ESTADOS, { message: 'estado invalido' })
  estado?: EstacionamientoEstado;

  @IsOptional()
  @IsArray({ message: 'zonas invalidas' })
  zonas?: EstacionamientoZona[];
}
