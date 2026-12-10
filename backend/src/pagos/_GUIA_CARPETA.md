# Guía de la carpeta `backend/src/pagos/` (Módulo de Pagos y Mercado Pago)

## ¿Qué hace esta carpeta?
Orquesta el cobro de **entradas pagas**, **ítems de catering** y **pases de estacionamiento** mediante **Mercado Pago** (`sandbox` o producción), valida criptográficamente la firma HMAC (`x-signature`) de los webhooks, emite automáticamente la entrada al aprobarse el pago y gestiona reembolsos.

## Archivos dentro de esta carpeta
- **`pagos.module.ts`**: Importa `EventosModule` y `EntradasModule`, y registra controlador, servicio y repositorios de pagos y webhooks.
- **`pagos.controller.ts`**: Expone los endpoints de creación de preferencias, procesamiento de pagos con tarjeta, consulta de estado, reembolsos y recepción de webhooks (`/api/pagos/*`).
- **`pagos.service.ts`**: Conecta con la API de Mercado Pago, verifica firmas HMAC con `timingSafeEqual`, acredita entradas/servicios de forma atómica y gestiona tarjetas guardadas.
- **`pagos.repository.ts`**: Persistencia TypeORM sobre la tabla `pagos` con soporte transaccional.
- **`webhook-notificaciones.repository.ts`**: Registra en `webhook_notificaciones` la bitácora de auditoría de cada notificación recibida.
- **`pagos.service.spec.ts`**: Pruebas unitarias de creación de pagos, validación HMAC y transiciones de estado.
