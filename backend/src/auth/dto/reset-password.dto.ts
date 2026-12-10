// =============================================================================
// ARCHIVO: backend/src/auth/dto/reset-password.dto.ts
// FUNCION: DTO de validacion para POST /api/auth/reset-password.
// Exige el token temporal de recuperacion y una nueva contrasena de 8+ caracteres.
// =============================================================================
import { IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString({ message: 'Token invalido' })
  token: string;

  @IsString({ message: 'Contrasena invalida' })
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  password: string;
}
