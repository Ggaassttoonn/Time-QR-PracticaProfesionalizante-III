# Guía de la carpeta `backend/src/time/` (Módulo de Diagnóstico y Salud)

## ¿Qué hace esta carpeta?
Expone el endpoint público `GET /api/time` para monitoreo, smoke tests de despliegue y verificación rápida de conectividad con el servidor NestJS.

## Archivos dentro de esta carpeta
- **`time.module.ts`**: Registra `TimeController` en `AppModule`.
- **`time.controller.ts`**: Responde con el nombre del servicio (`time-qr-backend`), fecha/hora ISO-8601, timestamp en milisegundos y zona horaria del servidor.
