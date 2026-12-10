// =============================================================================
// ARCHIVO: backend/src/auth/dto/login.dto.ts
// FUNCION: DTO de validacion para POST /api/auth/login.
// Normaliza espacios laterales del email antes de validar formato y contrasena.
// =============================================================================
import { Transform } from 'class-transformer';
import { IsEmail, IsString } from 'class-validator';
import { trimValue } from '../../common/helpers/text.helper';

export class LoginDto {
  @Transform(trimValue)
  @IsEmail({}, { message: 'Email invalido' })
  email: string;

  @IsString({ message: 'Contrasena invalida' })
  password: string;
}
