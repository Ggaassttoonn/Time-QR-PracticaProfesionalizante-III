# Relevamiento de requerimientos

> Sprint 1 — Anteproyecto (I) · Time QR.
> Entrevistas **simuladas** con perfiles de usuario (organizador, controlador, participante y
> administrador). El dispositivo admite relevamiento real o simulado.
> Hallazgos traducidos a RF en `requerimientos.md` y a historias en `backlog.md`.

## 1. Método

| Dato | Valor |
|---|---|
| Tipo | Entrevistas simuladas (minutas) |
| Fecha | 05/09/2026 |
| Contexto | Eventos chicos/medianos: recitales, ferias, conferencias |
| Instrumento | Guía de 6 preguntas por rol (problema actual, flujo deseado, riesgos, datos que necesitan) |
| Material de campo | Esta minuta (no hay audios: simulación) |

## 2. Minutas

### E1 · Organizadora de eventos (Lucía, productora independiente)

**Situación actual:** controla ingresos con lista impresa y sellos. No sabe cuántos entraron hasta el final. Le reutilizan entradas fotocopiadas.

**Pedidos:**
- Crear el evento (nombre, fecha, lugar, aforo) y publicarlo cuando esté listo.
- Que el aforo corte la emisión.
- Ver en el momento cuántas entradas se emitieron y cuántas se usaron.
- Anular una entrada si la persona no va o la vendió.

**Fuera de alcance (explícito):** no quiere cobros online en esta etapa.

**Traducción:** RF-09 a RF-13, RF-18, RF-20, RF-21.

### E2 · Controlador de puerta (Marcos, staff)

**Situación actual:** mira el papel, tacha a mano, discute si el nombre “parece” el de la lista. Filas largas.

**Pedidos:**
- Escanear un QR y ver en menos de un segundo si es válida, usada o vencida.
- Que el segundo escaneo no deje pasar.
- No crear eventos ni ver plata: solo validar.
- Quedar registro de quién validó y a qué hora (por si hay reclamo).

**Traducción:** RF-16, RF-17, RF-19 · rol `staff` en `roles-y-permisos.md`.

### E3 · Participante (Ana, asistente a recitales)

**Situación actual:** captura de pantalla del PDF o papel que se pierde. No sabe si la entrada sigue válida.

**Pedidos:**
- Registrarse y entrar con email/contraseña (y poder hacerlo con el celular vía QR).
- Generar su entrada y mostrar un QR en la puerta.
- Ver el estado (válida / usada / expirada) abriendo el enlace.

**No pidió:** pagar desde la app ni recibir la entrada por WhatsApp.

**Traducción:** RF-01 a RF-06, RF-14, RF-15, RF-16.

### E4 · Administrador / dueño del sistema (simulación Product Owner)

**Pedidos:**
- Cuatro roles: no todo el mundo ve todo.
- Cambiar el rol de un usuario (pasar a organizador o staff).
- Panel global: emitidas, escaneos, eventos activos, % asistencia.
- Que la autorización viva en el servidor (no solo ocultar botones).

**Traducción:** RF-07, RF-08, RF-20 · RNF-01, RNF-04.

## 3. Hallazgos → funcionalidades candidatas

| Hallazgo | Funcionalidad | RF | Historia (S3–S5) | Prioridad |
|---|---|---|---|---|
| Lista de papel y fraude | Entrada digital con token único + QR | RF-14, RF-15 | US-14, US-15 | Must |
| Reutilización de entradas | Validar una sola vez; segundo escaneo rechazado | RF-17 | US-17 | Must |
| No se sabe quién entró | Historial de accesos (quién, cuándo, resultado) | RF-19 | US-19 | Should |
| Filas lentas | Consulta de estado por token ≤ 1 s | RF-16, RNF-05 | US-16 | Must |
| Aforo ignorado | Cupo que bloquea emisiones extra | RF-13 | US-13 | Should |
| Decisiones a ciegas | Panel con emitidas / escaneos / % asistencia reales | RF-20 | US-20 | Must |
| Distintos trabajos en la puerta | Roles admin / organizer / staff / participant | RF-07, RF-08 | US-07, US-08 | Must / Should |
| Papel o captura perdida | Login + registro; QR-login desde el celular | RF-01, RF-02, RF-06 | US-01, US-02, US-06 | Must |
| Entrada de alguien que no va | Expirar manualmente | RF-18 | US-18 | Should |
| Evento aún no publicado | Borrador → publicado → cancelado | RF-12 | US-12 | Should |

Descartado por las entrevistas (queda fuera del MVP): pagos, app nativa, envío por email/WhatsApp, geolocalización.

## 4. Trazabilidad

El problema, los usuarios y el alcance de `fundamentacion.md` salen de E1–E4.
Los RF de `requerimientos.md` cubren todos los hallazgos de la tabla.
Las historias Must del `backlog.md` (S3–S5) son el recorte acordado para el MVP.
