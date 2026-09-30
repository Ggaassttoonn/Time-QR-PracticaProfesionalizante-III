import { IsString, IsOptional, IsInt, Min, IsISO8601 } from 'class-validator';

export class CreateEventoDto {
  @IsString({ message: 'nombre invalido' })
  nombre: string;

  @IsOptional()
  @IsString({ message: 'descripcion invalida' })
  descripcion?: string;

  @IsString({ message: 'lugar invalido' })
  lugar: string;

  @IsISO8601({}, { message: 'fecha_hora invalida' })
  fecha_hora: string;

  @IsInt({ message: 'aforo debe ser un entero' })
  @Min(1, { message: 'aforo debe ser mayor a 0' })
  aforo: number;

  @IsOptional()
  @IsString({ message: 'imagen_url invalida' })
  imagen_url?: string;
}
