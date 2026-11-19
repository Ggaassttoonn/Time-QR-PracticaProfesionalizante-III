# Definición de Terminado (Definition of Done — DoD)

> Time QR — Criterios transversales de calidad y completitud para historias de usuario, sprints y entregas.

La Definición de Terminado establece el umbral mínimo obligatorio para considerar que un incremento de producto está listo para integrarse en `main` y presentarse en revisión.

---

## 1. Nivel Historia de Usuario / Pull Request

Una historia de usuario o corrección de defecto se considera **Hecha** únicamente cuando cumple todos los siguientes puntos:

1. **Trazabilidad en GitHub:**
   - Asociada a un GitHub Issue (historia o bug) con etiqueta de épica (`e1-auth` … `e7-calidad`) y milestone del sprint correspondiente.
   - Los commits y/o Pull Request referencian el número de Issue (ej. `Closes #71`).
2. **Código y arquitectura:**
   - Respeta la estructura modular de NestJS (`controller` → `service` → `repository`) en `backend/src/` y la separación de vistas/hooks/API en `frontend/src/`.
   - Autorización por rol y propiedad validada siempre en servidor (`JwtAuthGuard`, `RolesGuard`, `canManageEvent`).
   - Consultas SQL parametrizadas (`$1`, `$2`, ...) sin interpolación directa de variables ni secretos hardcodeados.
3. **Pruebas automatizadas:**
   - Pruebas unitarias en backend (`*.spec.ts`) para reglas de negocio y casos borde.
   - Pruebas e2e en backend (`*.e2e-spec.ts` contra PostgreSQL real) cubriendo contratos HTTP (`200`/`201`/`400`/`401`/`403`/`404`/`409`).
   - Pruebas unitarias/de componente en frontend (`*.test.{js,jsx}` en Vitest) para utilidades, hooks y flujos de UI críticos.
4. **Integración Continua (CI) en verde:**
   - Pipeline `.github/workflows/ci.yml` aprobado sin errores en ambos jobs (`backend` y `frontend`: tests, `oxlint` y `build`).
5. **Documentación sincronizada:**
   - Si cambia un contrato de API, modelo de datos o decisión técnica, se actualiza en el mismo PR (`diseno-api.md`, `modelo-de-datos.md`, `decisiones.md`, `pruebas.md` o `backlog.md`).

---

## 2. Nivel Sprint

Al finalizar cada sprint de 2 semanas:

1. Todas las historias comprometidas están en columna **Hecho** o formalmente re-planificadas al siguiente sprint en `docs/backlog.md`.
2. Los defectos detectados durante el sprint están registrados como GitHub Issues, corregidos con prueba de regresión y cerrados.
3. El tablero de `docs/backlog.md` refleja el estado real del sprint (sin quedar congelado como "en curso").
4. Se ejecuta la **Retrospectiva** del sprint (`docs/retrospectiva.md`) con acciones concretas de mejora.
5. Si hubo incidentes o desvíos recurrentes, se documenta el **Análisis de Causa Raíz** (`docs/analisis-causa-raiz.md`).

---

## 3. Nivel Entrega / Release (Despliegue)

Para considerar el sistema listo para evaluación docente o puesta en marcha:

1. **Un solo comando de despliegue:** `docker-compose up -d --build` levanta `db` (PostgreSQL 16) y `backend` (NestJS + SPA compilado en `frontend/dist`) sin errores.
2. **Migraciones y seed reproducibles:** el esquema (`backend/db/migrations/`) y los usuarios de prueba por rol (`admin`, `organizer`, `staff`, `participant`) se aplican automáticamente al inicializar la base.
3. **Smoke test completo:**
   - `GET /api/time` responde `200`.
   - Login funciona para los 4 roles.
   - Flujo completo operativo: crear/publicar evento → emitir o pagar entrada → consultar billetera/QR → validar en puerta (idempotente) → verificar métricas en dashboard.
4. **Seguridad y configuración:** `.env.example` actualizado; ningún archivo `.env.local` ni credencial real versionado en Git.
