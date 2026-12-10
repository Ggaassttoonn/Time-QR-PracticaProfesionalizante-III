# Guía de la carpeta `backend/src/users/` (Módulo de Usuarios y Roles)

## ¿Qué hace esta carpeta?
Administra las cuentas de usuario del sistema (`/api/usuarios`), permitiendo al rol `admin` listar usuarios filtrados por rol y asignar nuevos roles (`admin`, `organizer`, `staff`, `participant`), además de proveer `UsersRepository` a otros módulos como `AuthModule` y `QrLoginModule`.

## Archivos dentro de esta carpeta
- **`users.module.ts`**: Registra y exporta `UsersController`, `UsersService` y `UsersRepository`.
- **`users.controller.ts`**: Expone `GET /api/usuarios` y `PATCH /api/usuarios/:id` protegidos con `JwtAuthGuard` y `@Roles('admin')`.
- **`users.service.ts`**: Serializa usuarios sin `password_hash` (`toPublicUser`) e impide que un administrador se quite a sí mismo el rol `admin`.
- **`users.repository.ts`**: Consultas y escrituras TypeORM sobre la tabla `usuarios`.
- **`dto/`**: DTO `UpdateRolDto` para validar cambios de rol.
- **`users.service.spec.ts`**: Pruebas unitarias de listado y reglas de cambio de rol.
