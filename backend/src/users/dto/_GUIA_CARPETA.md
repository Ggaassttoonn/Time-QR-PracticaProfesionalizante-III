# Guía de la carpeta `backend/src/users/dto/` (DTOs de Usuarios)

## ¿Qué hace esta carpeta?
Contiene las clases de validación de entrada para las operaciones administrativas sobre usuarios.

## Archivos dentro de esta carpeta
- **`update-rol.dto.ts`**: Verifica mediante `@IsEnum` que el nuevo `rol` enviado en `PATCH /api/usuarios/:id` sea uno de los 4 valores válidos (`admin`, `organizer`, `staff`, `participant`).
