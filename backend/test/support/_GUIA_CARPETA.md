# Guía de la carpeta `backend/test/support/` (Soporte y Utilidades para Pruebas E2E)

## ¿Qué hace esta carpeta?
Reúne la infraestructura compartida por todas las pruebas `*.e2e-spec.ts` para inicializar NestJS y preparar datos limpios en PostgreSQL antes de cada caso de prueba.

## Archivos dentro de esta carpeta
- **`real-db.ts`**: Verifica que `E2E_DATABASE_URL` apunte exclusivamente a una base local terminada en `_test`, ejecuta las migraciones SQL, limpia las tablas entre pruebas y ofrece fábricas de datos (`crearUsuario`, `crearEvento`, `crearEntrada`, `crearCatering`, `crearEstacionamiento`, `crearPago`).
- **`test-app.ts`**: Levanta el módulo completo `AppModule` aplicando `setupApp(app)` igual que en producción, y expone helpers para emitir cookies de sesión firmadas (`tokenPara`, `authCookie`, `extractCookie`).
