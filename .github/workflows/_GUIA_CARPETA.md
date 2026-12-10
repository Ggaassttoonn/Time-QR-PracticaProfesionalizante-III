# Guía de `.github/workflows/` (Integración Continua — CI)

## ¿Para qué sirve esta carpeta?
Define las automatizaciones de **GitHub Actions** que se ejecutan automáticamente en cada `push` o `pull_request` hacia `main` / `master`.

## Archivos
- **`ci.yml`**: Levanta una base PostgreSQL 16 real de prueba y ejecuta:
  1. **Backend**: tests unitarios (Jest), ESLint + Prettier, tests e2e con Supertest, `npm run build -w backend` y verificación de `backend/dist`.
  2. **Frontend**: tests unitarios (Vitest), linter `oxlint`, `npm run build -w frontend` y verificación de `frontend/dist`.
