# 03 · Preguntas Frecuentes del Tribunal (Defensa Técnica)

Respuestas directas, claras y con respaldo en el código por si los docentes profundizan en algún punto durante la defensa.

---

### 1. "¿El frontend solo envía datos para que el backend los valide, o hace algo más?"
* **Respuesta corta:** En materia de **seguridad y reglas de negocio**, el backend es siempre la autoridad final (nunca confiamos en el cliente). Pero técnicamente el frontend **no es pasivo**: ejecuta tareas que el servidor no puede hacer:
  1. **Hardware del dispositivo:** acceso a cámara en vivo y decodificación de video en `<canvas>` con `jsQR` ([BilleteraView.jsx](../frontend/src/components/BilleteraView.jsx)), GPS (`navigator.geolocation` en [LocationPickerModal.jsx](../frontend/src/components/LocationPickerModal.jsx)) y micrófono (`SpeechRecognition` en [DashboardView.jsx](../frontend/src/components/DashboardView.jsx)).
  2. **Seguridad PCI y OAuth en cliente:** tokeniza tarjetas dentro de iframes seguros de Mercado Pago sin que los números pasen por nuestro servidor ([CheckoutModal.jsx](../frontend/src/components/CheckoutModal.jsx)) y maneja el popup de Google Identity Services ([LoginView.jsx](../frontend/src/components/LoginView.jsx)).
  3. **Procesamiento gráfico local:** recorta, encuadra, desenfoca bordes y comprime portadas a JPEG `1280×720` en `<canvas>` antes de subirlas ([frameImage.js](../frontend/src/utils/frameImage.js)) y dibuja los PNG de los QR localmente ([useEntradaQr.js](../frontend/src/hooks/useEntradaQr.js)).
  4. **Ciclo de vida SPA/PWA:** renovación silenciosa de JWT ante `401` ([api/client.js](../frontend/src/api/client.js)), mapas interactivos `Leaflet` y caché offline con Service Worker ([public/sw.js](../frontend/public/sw.js)).

---

### 2. "¿Dónde se guarda el token de sesión (JWT) y por qué?"
* **Respuesta:** Los tokens (`token` de corta duración y `refresh_token` rotatorio) **nunca se guardan en `localStorage` ni viajan en URLs**, porque cualquier script malicioso (ataque XSS) podría robarlos.
* El backend los emite en **cookies `httpOnly` con `SameSite=Lax`**. En `localStorage` (`timeqr_session`) el frontend solo guarda datos públicos no sensibles (nombre, email y rol) para hidratar la interfaz visual rápido; la autorización real de cada endpoint la decide `JwtAuthGuard` leyendo la cookie en el servidor ([jwt-auth.guard.ts](../backend/src/common/guards/jwt-auth.guard.ts)).

---

### 3. "¿Qué pasa si dos personas intentan comprar o emitir la última entrada disponible al mismo tiempo?"
* **Respuesta:** Está resuelto con **transacciones y bloqueo pesimista en PostgreSQL**.
* En `EntradasRepository.crearConClient()` ([entradas.repository.ts](../backend/src/entradas/entradas.repository.ts)), al emitir una entrada se abre una transacción TypeORM y se lee la fila del evento con `lock: { mode: 'pessimistic_write' }` (`SELECT ... FOR UPDATE`).
* La segunda petición concurrente queda esperando en la base de datos hasta que la primera confirme (`COMMIT`). Cuando entra la segunda, ve `entradas_disponibles = 0`, aborta y `EntradasService` responde `409 Conflict ("El evento alcanzó el aforo")`. Además, la tabla `eventos` tiene una restricción `CHECK (entradas_disponibles >= 0)` en PostgreSQL (código `23514`) como segunda barrera de integridad.

---

### 4. "¿Qué pasa si en la puerta escanean dos veces seguidas el mismo código QR?"
* **Respuesta:** La validación en puerta es **idempotente y auditada**.
* En `EntradasRepository.marcarUsada()` ([entradas.repository.ts](../backend/src/entradas/entradas.repository.ts)) también bloqueamos la entrada con `FOR UPDATE` dentro de una transacción.
* El primer escaneo cambia el estado de `valida` a `usada`, graba `used_at = NOW()` e inserta un registro `aceptada` en la tabla `accesos`.
* Si la vuelven a escanear (incluso un segundo después desde otro celular), el sistema detecta `status === 'usada'`, **no vuelve a descontar ni permite el reingreso**, registra el intento repetido en `accesos` con detalle `"La entrada ya había sido usada"` y la interfaz alerta en pantalla que esa entrada ya fue utilizada.

---

### 5. "¿Qué contiene adentro el código QR? ¿Guarda datos del usuario o un JWT?"
* **Respuesta:** **No.** Por diseño (ver `ADR-004` en [docs/decisiones.md](../docs/decisiones.md)), el QR de una entrada solo codifica una URL compacta con un **UUID v4 aleatorio no predecible** (`https://dominio/entrada/<uuid>`).
* **Ventajas:**
  1. Al ser corto, el QR tiene baja densidad y se lee instantáneamente incluso en pantallas chicas o con poco brillo.
  2. No expone datos personales del asistente.
  3. Permite **revocación, cancelación o reembolso instantáneo** en base de datos (algo difícil si fuera un JWT firmado offline).
* En cambio, para el **QR-Login** (`ADR-013`), el secreto temporal de 2 minutos viaja en el fragmento `#token=...` o en el header `X-QR-Login-Token` para que nunca quede registrado en logs de servidores ni proxies.

---

### 6. "¿Dónde y cómo se validan los datos que llegan al backend?"
* **Respuesta:** En tres anillos antes de tocar la base de datos:
  1. **Formato y tipos (DTOs + Pipes):** `ValidationPipe` global en [setup-app.ts](../backend/src/config/setup-app.ts) con `class-validator` / `class-transformer` (rechaza payloads mal formados con `400 Bad Request`) y `ParseUUIDPipe` en parámetros de ruta.
  2. **Identidad y Rol (Guards):** `JwtAuthGuard` y `RolesGuard` ([roles.guard.ts](../backend/src/common/guards/roles.guard.ts)) verifican quién es el usuario y si su rol (`admin`, `organizer`, `staff`, `participant`) tiene permiso sobre el endpoint (`401` / `403`).
  3. **Reglas de Dominio e Integridad (Services + PostgreSQL):** los servicios validan propiedad del recurso (por ejemplo, que un `organizer` solo edite *sus* eventos y no los de otro organizador) y PostgreSQL refuerza claves foráneas, `UNIQUE` y `CHECK` constraints.

---

### 7. "¿Cómo manejan el esquema de la base de datos? ¿Usan `synchronize: true` en TypeORM?"
* **Respuesta:** **No, `synchronize` está en `false`** ([database.module.ts](../backend/src/database/database.module.ts)) porque en producción `synchronize: true` puede borrar o alterar columnas con pérdida de datos.
* Todo el acceso a datos de la aplicación usa **TypeORM** (`Repository`, `QueryBuilder` y transacciones), mientras que la evolución de tablas se controla con **migraciones SQL versionadas y reejecutables** en `backend/db/migrations/`. Al iniciar NestJS, `runAutoMigrations()` consulta la tabla `schema_migrations` y ejecuta en orden únicamente los archivos nuevos.

---

### 8. "¿Por qué el `Dockerfile` sirve el frontend desde NestJS en lugar de levantar dos servidores separados?"
* **Respuesta:** En desarrollo usamos dos servidores (`Vite` en `:5173` con proxy `/api` hacia `NestJS` en `:3000`) para tener *Hot Module Replacement* instantáneo.
* En producción ([Dockerfile](../Dockerfile) y [setup-app.ts](../backend/src/config/setup-app.ts)), compilamos React a archivos estáticos (`frontend/dist`) y NestJS sirve tanto `/api/*` como la SPA desde el mismo origen y puerto (`8087 -> 3000`). Eso **elimina problemas de CORS y cookies cross-domain**, simplifica el despliegue a un solo `docker compose up -d` y mantiene la imagen Docker liviana (~300 MB) sin instalar herramientas de desarrollo del frontend en el servidor.
