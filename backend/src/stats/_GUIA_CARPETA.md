# Guía de la carpeta `backend/src/stats/` (Módulo de Estadísticas e Historial de Accesos)

## ¿Qué hace esta carpeta?
Calcula en tiempo real las **métricas del panel de administración** (`/api/stats` y `/api/eventos/:id/stats`) y entrega la **auditoría de validaciones en puerta** (`/api/eventos/:id/accesos`).

## Archivos dentro de esta carpeta
- **`stats.module.ts`**: Importa `EventosModule` y `EntradasModule`, y registra `StatsController`, `StatsService` y `AccesosRepository`.
- **`stats.controller.ts`**: Expone los endpoints protegidos por JWT/rol para métricas globales (`admin`), métricas por evento (`admin` / organizador dueño) e historial de accesos (`admin` / organizador / `staff`).
- **`stats.service.ts`**: Verifica propiedad del evento (`canManageEvent`) y calcula entradas emitidas, válidas, usadas, expiradas, eventos activos y porcentaje de asistencia.
- **`accesos.repository.ts`**: Consulta los últimos 200 registros de `accesos` de un evento incluyendo el email del operador que validó en puerta.
- **`stats.service.spec.ts`**: Pruebas unitarias de cálculos de asistencia y control de acceso por propietario.
