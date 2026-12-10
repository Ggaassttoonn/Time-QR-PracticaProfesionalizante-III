// =============================================================================
// ARCHIVO: backend/src/auth/dto/register.dto.ts
// FUNCION: DTO de validacion para POST /api/auth/register.
// Valida email normalizado, contrasena de al menos 8 caracteres y nombre opcional.
// =============================================================================
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { trimValue } from '../../common/helpers/text.helper';

export class RegisterDto {
  @Transform(trimValue)
  @IsEmail({}, { message: 'Email invalido' })
  email: string;

  @IsString({ message: 'Contrasena invalida' })
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  password: string;

  @IsOptional()
  @IsString({ message: 'Nombre invalido' })
  nombre?: string;
}
