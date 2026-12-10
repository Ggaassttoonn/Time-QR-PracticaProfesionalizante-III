// =============================================================================
// ARCHIVO: backend/src/users/users.repository.ts
// FUNCION: Repositorio TypeORM de la tabla "usuarios".
// Busca cuentas por email/ID, crea registros nuevos y actualiza clave o rol.
// =============================================================================
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rol, Usuario } from '../common/domain.types';
import { isUuid } from '../common/helpers/uuid.helper';
import { UsuarioEntity } from '../database/entities';
import { primeraFila } from '../database/raw-rows';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly repo: Repository<UsuarioEntity>,
  ) {}

  async findByEmail(email: string): Promise<Usuario | null> {
    return this.repo.findOne({
      where: { email: email.toLowerCase(), activo: true },
    });
  }

  async findByEmailIncludingInactive(email: string): Promise<Usuario | null> {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  async findById(id: string): Promise<Usuario | null> {
    // id no UUID: no puede existir y PostgreSQL rechazaria el tipo.
    if (!isUuid(id)) return null;
    return this.repo.findOne({ where: { id, activo: true } });
  }

  async create(
    email: string,
    passwordHash: string,
    nombre: string,
    rol: Rol = 'participant',
  ): Promise<Usuario> {
    const usuario = this.repo.create({
      email: email.toLowerCase(),
      password_hash: passwordHash,
      nombre,
      rol,
    });
    return this.repo.save(usuario);
  }

  async list(filters: { rol?: Rol } = {}): Promise<Usuario[]> {
    return this.repo.find({
      where: {
        activo: true,
        ...(filters.rol ? { rol: filters.rol } : {}),
      },
      order: { created_at: 'DESC' },
    });
  }

  async updateRol(id: string, rol: Rol): Promise<Usuario | null> {
    return this.actualizarActivo(id, { rol });
  }

  async updatePassword(
    id: string,
    passwordHash: string,
  ): Promise<Usuario | null> {
    return this.actualizarActivo(id, { password_hash: passwordHash });
  }

  /** Actualiza un usuario activo y devuelve la fila modificada (o null). */
  private async actualizarActivo(
    id: string,
    cambios: Partial<Pick<UsuarioEntity, 'rol' | 'password_hash'>>,
  ): Promise<Usuario | null> {
    const resultado = await this.repo
      .createQueryBuilder()
      .update(UsuarioEntity)
      .set(cambios)
      .where('id = :id AND activo = true', { id })
      .returning('*')
      .execute();
    return primeraFila<Usuario>(resultado);
  }
}
