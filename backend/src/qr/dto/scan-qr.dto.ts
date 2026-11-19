import {
  IsString,
  IsNotEmpty,
  MaxLength,
  IsOptional,
  IsIn,
} from 'class-validator';

export type EstacionamientoAccion = 'ingreso' | 'egreso';

export class ScanQrDto {
  @IsString({ message: 'codigo QR invalido' })
  @IsNotEmpty({ message: 'codigo QR requerido' })
  @MaxLength(1000, { message: 'codigo QR invalido' })
  code: string;

  @IsOptional()
  @IsIn(['ingreso', 'egreso'], { message: 'accion invalida' })
  accion?: EstacionamientoAccion;
}
