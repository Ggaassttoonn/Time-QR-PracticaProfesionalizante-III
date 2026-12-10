// =============================================================================
// ARCHIVO: backend/src/estacionamientos/dto/create-estacionamiento.dto.ts
// FUNCION: DTO de validacion para crear un sector o lote de estacionamiento.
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
import {
  EstacionamientoEstado,
  EstacionamientoZona,
} from '../../common/domain.types';

export const ESTACIONAMIENTO_ESTADOS: EstacionamientoEstado[] = [
  'disponible',
  'lleno',
  'cerrado',
];

export class CreateEstacionamientoDto {
  // Ancla el estacionamiento a un evento concreto (igual que catering).
  @IsUUID('4', { message: 'evento_id invalido' })
  evento_id: string;

  @IsString({ message: 'nombre invalido' })
  @IsNotEmpty({ message: 'nombre invalido' })
  @MaxLength(120, { message: 'nombre invalido' })
  nombre: string;

  @IsString({ message: 'lugar invalido' })
  @IsNotEmpty({ message: 'lugar invalido' })
  @MaxLength(200, { message: 'lugar invalido' })
  lugar: string;

  @Type(() => Number)
  @IsInt({ message: 'capacidad debe ser un entero mayor a 0' })
  @Min(1, { message: 'capacidad debe ser un entero mayor a 0' })
  capacidad: number;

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
