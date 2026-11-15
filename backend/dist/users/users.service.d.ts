import { UsersRepository } from './users.repository';
import { Rol, Usuario } from '../common/domain.types';
export declare class UsersService {
    private readonly usersRepository;
    constructor(usersRepository: UsersRepository);
    list(rol?: Rol): Promise<import("../common/domain.types").UsuarioPublico[]>;
    updateRol(id: string, rol: Rol, currentUser: Usuario): Promise<import("../common/domain.types").UsuarioPublico>;
}
