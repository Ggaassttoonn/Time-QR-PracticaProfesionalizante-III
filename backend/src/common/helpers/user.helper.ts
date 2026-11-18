import { Usuario, UsuarioPublico } from '../domain.types';

export function toPublicUser(user: Usuario): UsuarioPublico {
  if (typeof user.toPublico === 'function') {
    return user.toPublico();
  }
  return {
    id: user.id,
    email: user.email,
    name: user.nombre,
    rol: user.rol,
  };
}
