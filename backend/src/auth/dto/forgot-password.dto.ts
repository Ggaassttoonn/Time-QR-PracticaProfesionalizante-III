// =============================================================================
// ARCHIVO: backend/src/auth/dto/forgot-password.dto.ts
// FUNCION: DTO de validacion para solicitar recuperacion de contrasena por email.
// =============================================================================
import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';
import { trimValue } from '../../common/helpers/text.helper';

export class ForgotPasswordDto {
  @Transform(trimValue)
  @IsEmail({}, { message: 'Email invalido' })
  email: string;
}
