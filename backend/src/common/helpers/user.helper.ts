import { Usuario, UsuarioPublico } from '../domain.types';

export function toPublicUser(user: Usuario): UsuarioPublico {
  return {
    id: user.id,
    email: user.email,
    name: user.nombre,
    rol: user.rol,
  };
}
