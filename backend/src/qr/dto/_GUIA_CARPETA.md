# Guía de la carpeta `backend/src/qr/dto/` (DTOs de QR)

## ¿Qué hace esta carpeta?
Define las validaciones de entrada para los endpoints de generación y lectura unificada de códigos QR.

## Archivos dentro de esta carpeta
- **`generate-qr.dto.ts`**: Valida el texto a codificar (`text`), dimensiones (`width` entre 64 y 1024 px), margen, colores y formato de salida.
- **`scan-qr.dto.ts`**: Valida la cadena escaneada (`code`) y la acción opcional (`ingreso` o `egreso`) utilizada para estacionamientos.
