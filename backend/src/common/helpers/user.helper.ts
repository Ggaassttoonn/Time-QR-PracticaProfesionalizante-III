// =============================================================================
// ARCHIVO: backend/src/common/helpers/user.helper.ts
// FUNCION: Convierte una entidad Usuario al objeto seguro UsuarioPublico
// ({ id, email, name, rol }) omitiendo siempre password_hash.
// =============================================================================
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
