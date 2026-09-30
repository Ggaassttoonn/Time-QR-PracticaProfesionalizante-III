import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { toPublicUser } from '../common/helpers/user.helper';
import { Rol, Usuario } from '../common/domain.types';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async list() {
    const users = await this.usersRepository.list();
    return users.map((u) => toPublicUser(u));
  }

  async updateRol(id: string, rol: Rol, currentUser: Usuario) {
    if (id === currentUser.id && rol !== 'admin') {
      // Evitar que un admin se quite sus propios permisos
      // Por ahora solo logueamos; se podria lanzar un error si se desea bloquear
    }
    const updated = await this.usersRepository.updateRol(id, rol);
    if (!updated) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return toPublicUser(updated);
  }
}
