import { UsersService } from './users.service';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Usuario } from '../common/domain.types';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    list(rol?: string): Promise<{
        usuarios: import("../common/domain.types").UsuarioPublico[];
    }>;
    updateRol(id: string, dto: UpdateRolDto, user: Usuario): Promise<{
        user: import("../common/domain.types").UsuarioPublico;
    }>;
}
