# Guía de la carpeta `backend/src/eventos/dto/` (DTOs de Eventos)

## ¿Qué hace esta carpeta?
Define las clases de validación de datos de entrada (`class-validator`) para crear y editar eventos.

## Archivos dentro de esta carpeta
- **`create-evento.dto.ts`**: Valida `nombre`, `lugar`, `direccion`, `fecha_hora` (formato ISO-8601), `aforo` / `entradas_disponibles`, `precio`, URLs de imagen y flags de servicios (`tiene_catering`, `tiene_estacionamiento`).
- **`update-evento.dto.ts`**: Permite actualizar de manera parcial los campos editables de un evento.
