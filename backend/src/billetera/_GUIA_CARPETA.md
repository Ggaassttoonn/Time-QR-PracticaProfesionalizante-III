# Guía de la carpeta `backend/src/billetera/` (Módulo de Billetera / Mis Tickets)

## ¿Qué hace esta carpeta?
Reúne en un solo endpoint (`/api/billetera`) todas las **entradas de eventos**, **consumos de catering** y **pases de estacionamiento** adquiridos por el usuario autenticado, junto con sus códigos QR listos para presentar en puerta y el cálculo del saldo activo.

## Archivos dentro de esta carpeta
- **`billetera.module.ts`**: Importa los módulos de pagos, entradas, catering y estacionamientos, y registra `BilleteraController` y `BilleteraService`.
- **`billetera.controller.ts`**: Expone los endpoints protegidos por JWT para consultar la billetera del usuario actual.
- **`billetera.service.ts`**: Cruza en lote (sin consultas N+1) las entradas del titular y sus pagos aprobados, arma cada ítem con su QR correspondiente y separa tickets activos del historial (`saldoDeTicketsActivos`).
- **`billetera.service.spec.ts`**: Pruebas unitarias con Jest para la agregación de ítems y cálculo de saldo activo.
