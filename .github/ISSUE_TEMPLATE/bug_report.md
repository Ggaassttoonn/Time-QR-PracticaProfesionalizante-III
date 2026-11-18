---
name: Reporte de Bug / Defecto
about: Registrar un defecto detectado en pruebas o en ejecución
title: "[BUG] "
labels: bug
---

## Descripción
Breve descripción del comportamiento incorrecto observado.

## Comportamiento esperado
Qué debería ocurrir según `docs/diseno-api.md` o `docs/requerimientos.md`.

## Pasos para reproducir
1. ...
2. ...

## Módulo / archivo afectado
- Backend / Frontend:
- Épica (`e1-auth` … `e7-calidad`):
- Sprint:

## Verificación y cierre
- [ ] Prueba automatizada (unitaria o e2e) que reproduce el defecto agregada.
- [ ] Corrección implementada sin romper la suite existente.
- [ ] CI (`.github/workflows/ci.yml`) en verde.
- [ ] Documentado en `docs/pruebas.md` / `docs/backlog.md` (y en `docs/analisis-causa-raiz.md` si corresponde).
