import { IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString({ message: 'Token invalido' })
  token: string;

  @IsString({ message: 'Contrasena invalida' })
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  password: string;
}
