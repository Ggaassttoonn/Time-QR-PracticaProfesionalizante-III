# Guía de la carpeta `frontend/src/assets/` (Recursos Empaquetados por Vite)

## ¿Qué hace esta carpeta?
Contiene recursos gráficos estáticos que pueden importarse desde módulos JavaScript/JSX para que Vite les agregue hash de versión en `frontend/dist/assets/` (a diferencia de `frontend/public/`, cuyos archivos se sirven con ruta fija desde `/`).

## Archivos
- **`react.svg` / `vite.svg` / `hero.png`**: Recursos gráficos base de la plantilla oficial de React + Vite conservados como referencia de assets empaquetables. Las imágenes públicas de la aplicación (íconos PWA, categorías de catering y portadas de eventos) residen en `frontend/public/`.
