# Guía de la carpeta `backend/src/catering/dto/` (DTOs de Catering)

## ¿Qué hace esta carpeta?
Define las clases de validación de entrada (`class-validator`) para crear y actualizar ítems del menú de catering de un evento.

## Archivos dentro de esta carpeta
- **`create-catering.dto.ts`**: Valida los campos obligatorios (`categoria`, `nombre`, `precio >= 0`) y opcionales (`descripcion`, `activo`, `imagen_url`) al dar de alta un producto.
- **`update-catering.dto.ts`**: Permite actualizar de forma parcial cualquiera de los campos de un ítem de catering existente.
