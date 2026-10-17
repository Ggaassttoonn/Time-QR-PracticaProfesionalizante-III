import { Transform } from 'class-transformer';
import { IsEmail } from 'class-validator';
import { trimValue } from '../../common/helpers/text.helper';

export class ForgotPasswordDto {
  @Transform(trimValue)
  @IsEmail({}, { message: 'Email invalido' })
  email: string;
}
