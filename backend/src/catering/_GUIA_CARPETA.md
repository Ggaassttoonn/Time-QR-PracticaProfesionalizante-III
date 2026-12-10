# Guía de la carpeta `backend/src/catering/` (Módulo de Catering por Evento)

## ¿Qué hace esta carpeta?
Administra el menú de productos y servicios de gastronomía (`catering`) ofrecidos por cada evento, el catálogo maestro (`/api/catering`), la compra de ítems mediante Mercado Pago y la validación de consumo por QR en puerta.

## Archivos dentro de esta carpeta
- **`catering.module.ts`**: Importa `EventosModule` y `PagosModule`, y registra controlador, servicio y repositorio de catering.
- **`catering.controller.ts`**: Expone las rutas `/api/eventos/:id/catering` y `/api/catering/*` para listar, crear, editar, eliminar, comprar y validar ítems.
- **`catering.service.ts`**: Verifica propiedad del evento (`canManageEvent`), filtra visibilidad de ítems inactivos/borradores según el rol y resuelve códigos QR de catering.
- **`catering.repository.ts`**: Ejecuta las operaciones TypeORM sobre la tabla `catering`.
- **`dto/`**: DTOs de validación para alta (`CreateCateringDto`) y edición (`UpdateCateringDto`).
- **`catering.service.spec.ts`**: Pruebas unitarias de reglas de visibilidad y autorización.
