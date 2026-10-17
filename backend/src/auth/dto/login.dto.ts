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
