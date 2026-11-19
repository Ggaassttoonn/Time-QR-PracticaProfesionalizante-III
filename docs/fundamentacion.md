# Fundamentación del proyecto

> Sprint 1 — Anteproyecto (I). Elaborado a partir del relevamiento (`relevamiento.md`) y del estado actual del repositorio Time QR.
> Proyecto: **Time QR** · Autor: Riquel Azula, Horacio Gastón · Modalidad: individual.

## 1. Problema

Los organizadores de eventos pequeños y medianos (recitales, ferias, conferencias, torneos,
muestras) suelen controlar el ingreso con entradas de papel o listas escritas a mano. Esto provoca:

- **Demoras y filas** en el acceso por verificación manual y lenta de cada asistente.
- **Fraude**: entradas falsificadas, duplicadas o reutilizadas, sin forma simple de detectarlo.
- **Pérdida de información**: no se sabe en el momento cuántas personas ingresaron ni cuántas faltaron.
- **Falta de trazabilidad**: no queda registro de quién validó cada acceso ni a qué hora.
- **Decisiones a ciegas**: sin datos de asistencia real, es difícil ajustar aforo, personal o logística.

El control suele recaer en personal sin herramientas específicas, que no puede verificar una entrada
con confianza ni dejar evidencia del proceso.

## 2. Usuarios destinatarios

| Perfil | Descripción | Necesidad principal |
|---|---|---|
| **Administrador** | Dueño o responsable general del sistema/eventos. | Gestionar todo: eventos, usuarios, roles y ver estadísticas globales. |
| **Organizador** | Productor o responsable de un evento puntual. | Crear y publicar eventos, emitir entradas y conocer la asistencia de *su* evento. |
| **Controlador (portero / staff)** | Personal que valida entradas en la puerta. | Verificar rápido y con certeza si una entrada es válida, usada o expirada. |
| **Participante / asistente** | Persona que obtiene una entrada a un evento. | Conseguir su entrada digital con QR y presentarla sin complicaciones. |

## 3. Alcance

**Incluye:**

- Registro, inicio y cierre de sesión, e ingreso alternativo mediante QR.
- Gestión de **roles y permisos** (administrador, organizador, controlador, participante).
- **Gestión de eventos**: alta, edición, publicación/cancelación, aforo y fecha.
- **Emisión de entradas** digitales con código QR único.
- **Verificación de entradas** en la puerta: válida, usada o expirada.
- **Panel de administración** con métricas de emisión, escaneos y asistencia.
- **Historial/trazabilidad** de validaciones por evento.

**Queda fuera (para esta entrega):**

- Pagos y pasarelas de cobro en línea (las entradas se emiten sin cobro).
- Aplicación móvil nativa (se resuelve como app web responsiva).
- Envío de entradas por email/WhatsApp (se accede por enlace/QR).
- Geolocalización, control de aforo en vivo por puerta y hardware lector dedicado.
- Analítica avanzada (BI) y reportes exportables (postergado a mejoras futuras).

## 4. Funcionalidades principales

1. **Autenticación**: registro, login con email y contraseña, "recordarme", QR-login y logout.
2. **Roles y permisos**: cada usuario accede solo a lo que su rol permite.
3. **Eventos**: alta, edición, listado, detalle y publicación/cancelación con fecha y aforo.
4. **Emisión de entradas**: generación de entrada con token único y QR asociado.
5. **Verificación de acceso**: consulta y validación del estado de una entrada (marcar como usada).
6. **Panel del organizador/admin**: estadísticas de entradas emitidas, escaneadas y asistencia.
7. **Historial de accesos**: registro de cada validación para auditoría.

## 5. Valor esperado

Time QR **digitaliza y agiliza el control de acceso** a eventos: reduce el tiempo de ingreso, evita
el fraude por entradas reutilizadas y entrega información de asistencia en tiempo real. El
organizador gana una herramienta simple para gestionar sus eventos y datos concretos para decidir;
el personal de puerta valida con un escaneo; y el asistente accede con una entrada digital, sin
papel. En conjunto, el sistema aporta **trazabilidad, transparencia y datos** donde antes solo había
listas y estimaciones.

## 6. Estado actual (punto de partida del repositorio)

> Nota (actualización posterior): esta sección describe el punto de partida del Sprint 1, cuando el repositorio era un proyecto Next.js. El backend actual es **NestJS 11** con TypeORM y PostgreSQL (ver `docs/stack.md`); el proyecto Next.js original se conserva en `backend-backup-20260924-100130/`.

El repositorio ya cuenta con un esqueleto funcional que sirve de base para esta especificación:

- **Backend** Next.js (Route Handlers) + TypeScript con endpoints de login, emisión de entradas,
  consulta/uso/expiración por token, listado con estadísticas, QR-login y hora del servicio.
- **Frontend** React + Vite con vistas de login, panel admin (métricas de demostración) y pantalla
  de entrada (`/entrada/:token`) con estados válida, usada, expirada e inexistente.
- Persistencia **en memoria** (`backend/app/api/**/_store.ts`), a reemplazar por base de datos en S3.

Los requerimientos de `requerimientos.md` describen el sistema objetivo tomando esta base como
referencia y ordenando su evolución por módulos.
