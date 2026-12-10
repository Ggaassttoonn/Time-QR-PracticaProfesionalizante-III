# Guía de la carpeta `backend/src/qr-login/` (Módulo de Inicio de Sesión por QR)

## ¿Qué hace esta carpeta?
Permite iniciar sesión en una computadora sin escribir contraseña (`/api/qr-login/*`): la PC genera una sesión temporal con código QR (vigencia de 2 minutos), el usuario lo escanea desde un celular donde ya tiene sesión activa y aprueba el acceso para que la PC reciba sus cookies `httpOnly`.

## Archivos dentro de esta carpeta
- **`qr-login.module.ts`**: Importa `UsersModule` y `AuthModule`, y registra controlador, servicio y repositorio.
- **`qr-login.controller.ts`**: Expone la creación de sesión, polling de estado, imagen del QR y flujo de aprobación (`/approve`), colocando el token en el fragmento `#token=` para no filtrarlo en logs ni headers `Referer`.
- **`qr-login.service.ts`**: Coordina la creación, consulta con expiración automática, aprobación atómica de un solo uso y emisión de tokens JWT para la PC.
- **`qr-login.repository.ts`**: Opera sobre la tabla `sesiones_qr` usando el reloj de PostgreSQL para el TTL de 2 minutos.
- **`qr-login.service.spec.ts`**: Pruebas unitarias del ciclo de vida de la sesión QR.
