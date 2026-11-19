import { Repository } from 'typeorm';
import { Rol, Usuario } from '../common/domain.types';
import { UsuarioEntity } from '../database/entities';
export declare class UsersRepository {
    private readonly repo;
    constructor(repo: Repository<UsuarioEntity>);
    findByEmail(email: string): Promise<Usuario | null>;
    findByEmailIncludingInactive(email: string): Promise<Usuario | null>;
    findById(id: string): Promise<Usuario | null>;
    create(email: string, passwordHash: string, nombre: string, rol?: Rol): Promise<Usuario>;
    list(filters?: {
        rol?: Rol;
    }): Promise<Usuario[]>;
    updateRol(id: string, rol: Rol): Promise<Usuario | null>;
    updatePassword(id: string, passwordHash: string): Promise<Usuario | null>;
    private actualizarActivo;
}
