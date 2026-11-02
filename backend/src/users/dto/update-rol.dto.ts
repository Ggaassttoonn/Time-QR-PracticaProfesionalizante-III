import { IsEnum } from 'class-validator';
import { Rol } from '../../common/domain.types';

const ROLES: Rol[] = ['admin', 'organizer', 'staff', 'participant'];

export class UpdateRolDto {
  @IsEnum(ROLES, { message: 'Rol invalido' })
  rol: Rol;
}
