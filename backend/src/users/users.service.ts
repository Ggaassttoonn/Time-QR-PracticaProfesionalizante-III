// =============================================================================
// ARCHIVO: backend/src/users/users.service.ts
// FUNCION: Reglas de negocio para listar usuarios y cambiar roles (impidiendo
// que un administrador se quite a si mismo el rol de admin).
// =============================================================================
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { toPublicUser } from '../common/helpers/user.helper';
import { Rol, Usuario } from '../common/domain.types';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async list(rol?: Rol) {
    const users = await this.usersRepository.list(rol ? { rol } : {});
    return users.map((u) => toPublicUser(u));
  }

  async updateRol(id: string, rol: Rol, currentUser: Usuario) {
    if (id === currentUser.id && rol !== 'admin') {
      throw new ForbiddenException(
        'No puedes quitarte tu propio rol de administrador',
      );
    }
    const updated = await this.usersRepository.updateRol(id, rol);
    if (!updated) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return toPublicUser(updated);
  }
}
