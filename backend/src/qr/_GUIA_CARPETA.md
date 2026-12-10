# Guía de la carpeta `backend/src/qr/` (Módulo de Generación y Lector QR Unificado)

## ¿Qué hace esta carpeta?
Provee un servicio `@Global()` para **renderizar códigos QR** (`PNG`, `SVG` y `DataURL` base64) y un **lector unificado en puerta** (`/api/qr/*`) capaz de identificar y validar con un solo escáner entradas de eventos, tickets de catering, pases de estacionamiento y sesiones de QR-login.

## Archivos dentro de esta carpeta
- **`qr.module.ts`**: Módulo global que integra entradas, estacionamientos, catering, eventos, QR-login y pagos, exportando `QrService`.
- **`qr.controller.ts`**: Expone los endpoints para generar imágenes QR, verificar qué representa un código y ejecutar su validación/consumo según el tipo detectado.
- **`qr.service.ts`**: Envuelve la librería `qrcode` para renderizar imágenes y parsea cualquier URL o cadena escaneada (`ParsedQrCode`).
- **`dto/`**: DTOs de validación para generación (`GenerateQrDto`) y escaneo (`ScanQrDto`).
- **`qr.service.spec.ts`**: Pruebas unitarias de renderizado y detección de formatos de QR.
