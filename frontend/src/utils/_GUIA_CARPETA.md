# Guía de la carpeta `frontend/src/utils/` (Funciones Auxiliares)

## ¿Qué hace esta carpeta?
Agrupa utilidades puras y helpers sin dependencia directa de vistas para procesamiento de imágenes, mapas, multimedia y mensajes de error OAuth.

## Archivos
- **`frameImage.js`**: Encuadra y exporta en formato JPEG (1280×720) cualquier imagen seleccionada por el usuario usando `<canvas>` con zoom, desplazamiento y relleno desenfocado.
- **`googleAuthError.js`**: Traduce códigos de error de Google Identity Services y OAuth (`origin_mismatch`, `redirect_uri_mismatch`, `popup_failed_to_open`, etc.) a mensajes claros en español.
- **`mapModalStore.js`**: Store liviano con suscripción para abrir y cerrar `MapModal` desde cualquier componente sin pasar props por múltiples niveles.
- **`maps.js`**: Construcción de enlaces de búsqueda en Google Maps a partir de la dirección del evento y geocodificación inversa desde GPS con Nominatim (OpenStreetMap).
- **`maps.test.js`**: Pruebas unitarias de armado de consultas y URLs de mapas.
- **`media.js`**: Reconocimiento de enlaces de video directo, YouTube, Vimeo o GIF y generación de URLs embebibles (`youtube-nocookie` y `player.vimeo.com`).
- **`media.test.js`**: Pruebas unitarias para validación y extracción de identificadores multimedia.
