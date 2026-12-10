# Guía de la carpeta `backend/src/eventos/` (Módulo de Eventos)

## ¿Qué hace esta carpeta?
Implementa la gestión completa de **eventos** (`/api/eventos`): alta en borrador, listado filtrado por rol y visibilidad, consulta de detalle, edición por propietario o administrador, publicación, cancelación, borrado seguro y subida de imágenes de portada y ticket.

## Archivos dentro de esta carpeta
- **`eventos.module.ts`**: Registra y exporta `EventosController`, `EventosService` y `EventosRepository`.
- **`eventos.controller.ts`**: Define los endpoints CRUD, transiciones `/publicar` y `/cancelar`, y subida de archivos (`multer` hacia `backend/uploads/`).
- **`eventos.service.ts`**: Valida fechas futuras, cupos, propiedad del organizador (`canManageEvent`), transiciones de estado válidas y bloqueo de borrado si existen entradas emitidas.
- **`eventos.repository.ts`**: Ejecuta las operaciones TypeORM sobre la tabla `eventos` respetando las reglas de lectura por rol.
- **`dto/`**: DTOs de validación para alta (`CreateEventoDto`) y edición (`UpdateEventoDto`).
- **`eventos.service.spec.ts`**: Pruebas unitarias de reglas de negocio, estados y permisos.
