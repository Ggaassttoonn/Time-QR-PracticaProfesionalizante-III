# Guía de la carpeta `backend/src/database/entities/` (Entidades TypeORM del Dominio)

## ¿Qué hace esta carpeta?
Define todas las **clases de entidad TypeORM (`@Entity`)** que mapean las tablas de PostgreSQL 16, sus relaciones (`@ManyToOne`, `@OneToMany`, `@JoinColumn`) y sus métodos de dominio orientados a objetos.

## Archivos dentro de esta carpeta
- **`index.ts`**: Re-exporta todas las entidades y el arreglo `ALL_ENTITIES` consumido por `DatabaseModule`.
- **`types.ts`**: Define los tipos TypeScript de enumeraciones (`Rol`, `EventoEstado`, `EntradaStatus`, `PagoEstado`, etc.) y estructuras auxiliares (`UsuarioPublico`, `EstacionamientoZona`, `JwtPayload`).
- **`usuario.entity.ts`**: Tabla `usuarios` (cuentas, roles y métodos de autorización/proyección pública).
- **`evento.entity.ts`**: Tabla `eventos` (eventos, organizador, aforo, precio, estado y banderas de servicios).
- **`entrada.entity.ts`**: Tabla `entradas` (tickets con token QR UUID, titular, estado y vencimiento).
- **`acceso.entity.ts`**: Tabla `accesos` (auditoría de cada intento de validación o anulación en puerta).
- **`catering.entity.ts`**: Tabla `catering` (ítems gastronómicos asociados a un evento).
- **`estacionamiento.entity.ts`**: Tabla `estacionamientos` (sectores, capacidad, ocupación, tarifas y zonas).
- **`pago.entity.ts`**: Tabla `pagos` (transacciones de Mercado Pago para entradas, catering y estacionamientos).
- **`sesion-qr.entity.ts`**: Tabla `sesiones_qr` (sesiones temporales de inicio de sesión por QR).
- **`refresh-token.entity.ts`**: Tabla `refresh_tokens` (hashes de refresh tokens rotatorios).
- **`tokens-recuperacion.entity.ts`**: Tabla `tokens_recuperacion` (tokens de un solo uso para recuperar clave).
- **`webhook-notificacion.entity.ts`**: Tabla `webhook_notificaciones` (bitácora de notificaciones de Mercado Pago).
- **`entities.spec.ts`**: Pruebas unitarias de los métodos de negocio de las entidades.
