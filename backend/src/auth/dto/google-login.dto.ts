// =============================================================================
// ARCHIVO: backend/src/auth/dto/google-login.dto.ts
// FUNCION: DTO de validacion para el inicio de sesion con Google Identity Services.
// Acepta el ID token (credential) o el accessToken devuelto por el popup OAuth.
// =============================================================================
import { IsOptional, IsString } from 'class-validator';

export class GoogleLoginDto {
  @IsOptional()
  @IsString()
  credential?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;
}
