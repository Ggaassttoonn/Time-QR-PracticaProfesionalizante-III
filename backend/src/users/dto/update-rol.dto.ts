// =============================================================================
// ARCHIVO: backend/src/users/dto/update-rol.dto.ts
// FUNCION: DTO de validacion para PATCH /api/usuarios/:id (cambio de rol).
// =============================================================================
import { IsEnum } from 'class-validator';
import { Rol } from '../../common/domain.types';

const ROLES: Rol[] = ['admin', 'organizer', 'staff', 'participant'];

export class UpdateRolDto {
  @IsEnum(ROLES, { message: 'Rol invalido' })
  rol: Rol;
}
