# Guía de la carpeta `backend/src/estacionamientos/` (Módulo de Estacionamientos)

## ¿Qué hace esta carpeta?
Administra los lotes y lugares de **estacionamiento** asociados a los eventos (`/api/estacionamientos`), incluyendo capacidad, ocupación en tiempo real, grilla de zonas, pagos con Mercado Pago y validación QR de ingreso/egreso.

## Archivos dentro de esta carpeta
- **`estacionamientos.module.ts`**: Importa `PagosModule` y `EventosModule`, y registra controlador, servicio y repositorio.
- **`estacionamientos.controller.ts`**: Expone los endpoints CRUD, compra de pases y validación QR de ingreso/egreso.
- **`estacionamientos.service.ts`**: Controla permisos por rol/propietario, cambios de estado (`disponible`, `lleno`, `cerrado`), cupos libres y lectura de QR.
- **`estacionamientos.repository.ts`**: Ejecuta las consultas y actualizaciones TypeORM sobre la tabla `estacionamientos`.
- **`dto/`**: DTOs de validación para alta (`CreateEstacionamientoDto`) y edición (`UpdateEstacionamientoDto`).
- **`estacionamientos.service.spec.ts`**: Pruebas unitarias de cupos, transiciones de estado y autorización.
