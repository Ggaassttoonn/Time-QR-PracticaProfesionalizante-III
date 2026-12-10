# Guía de la carpeta `frontend/src/test/` (Configuración Global de Pruebas)

## ¿Qué hace esta carpeta?
Prepara el entorno compartido que Vitest ejecuta antes de cada archivo `*.test.{js,jsx}` del frontend.

## Archivos
- **`setup.js`**: Archivo registrado en `setupFiles` dentro de `vitest.config.js`. Habilita las aserciones de DOM de `@testing-library/jest-dom/vitest` (como `toBeInTheDocument` o `toHaveAttribute`) y limpia el árbol renderizado (`cleanup()`) después de cada prueba.
