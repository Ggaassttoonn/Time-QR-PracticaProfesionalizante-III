# Guía de la carpeta `backend/src/entradas/` (Módulo de Entradas Digitales y Puerta)

## ¿Qué hace esta carpeta?
Gestiona el ciclo completo de las **entradas con código QR**: emisión verificando evento publicado y cupo disponible, consulta pública por token (`/api/entrada/:token`), validación idempotente en puerta (`/usar`), expiración manual, cancelación y listado con estadísticas.

## Archivos dentro de esta carpeta
- **`entradas.module.ts`**: Importa `EventosModule` y registra `EntradasController`, `EntradasService` y `EntradasRepository`.
- **`entradas.controller.ts`**: Define las rutas públicas (`GET /api/entrada/:token`) y protegidas por JWT/rol (`POST /api/eventos/:id/entradas`, `POST /api/entrada/:token/usar`, `POST /api/entrada/:token/expirar`, `GET /api/entradas`).
- **`entradas.service.ts`**: Traduce errores de dominio a códigos HTTP (`403`, `404`, `409`), valida roles (`admin`, `organizer`, `staff`) y propiedad del evento.
- **`entradas.repository.ts`**: Ejecuta transacciones TypeORM con bloqueo pesimista (`FOR UPDATE`) para evitar sobreventa de aforo y registra cada intento en la tabla `accesos`.
- **`entradas.service.spec.ts`**: Pruebas unitarias de emisión, aforo, idempotencia y permisos.
