# Guía de la carpeta `backend/src/geo/` (Módulo de Geolocalización y Mapas)

## ¿Qué hace esta carpeta?
Provee servicios de **búsqueda geográfica y geocodificación** (`/api/geo`) para convertir direcciones de eventos en coordenadas (`lat`, `lon`) mostradas en los mapas interactivos con Leaflet del frontend.

## Archivos dentro de esta carpeta
- **`geo.module.ts`**: Registra `GeoController` y `GeoService`.
- **`geo.controller.ts`**: Expone los endpoints HTTP de búsqueda y resolución de direcciones.
- **`geo.service.ts`**: Consulta el servicio Nominatim (OpenStreetMap) aplicando caché en memoria por 24 horas y límite de tasa (1 petición por segundo) para evitar bloqueos externos.
