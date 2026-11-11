# Deploy en el servidor Linux (Docker)

Puerto asignado para este proyecto: **8087** (el 8080 es del profesor).

El backend Nest sirve la API (`/api`) y el build estatico del frontend desde
el mismo proceso (ver `backend/src/config/setup-app.ts`), asi que todo el
proyecto corre en **un solo contenedor** detras del puerto 8087, mas un
contenedor de Postgres.

## Deploy ACTUAL en produccion (systemd + Neon)

El servidor corre hoy **sin Docker**: el backend Node como servicio de
systemd y la base en Neon (Postgres cloud). URL publica:
`http://149.34.224.89:8087`.

Layout en el servidor (`riquelazula`):

- `~/time-qr-app/backend` — `dist/` (compilado), `.env` (produccion, con
  credenciales reales de Mercado Pago), `db/migrations/`, `uploads/`.
- `~/time-qr-app/frontend` — `dist/` (build de Vite).
- `~/time-qr-app/node_modules` — dependencias (compartidas del monorepo).
- Servicio: `systemctl --user {status,restart} timeqr.service` (corre
  `node dist/main.js` desde `~/time-qr-app/backend`, con linger activado).

### Actualizar el deploy (desde la maquina local)

1. Commitear y pushear (el build siempre se hace local).
2. `npm run build` (frontend + backend).
3. Subir el build:

   ```bash
   ssh timeqr-server 'mv ~/time-qr-app/backend/dist ~/time-qr-app/backend/dist.prev && mv ~/time-qr-app/frontend/dist ~/time-qr-app/frontend/dist.prev'
   scp -r backend/dist timeqr-server:~/time-qr-app/backend/dist
   scp -r frontend/dist timeqr-server:~/time-qr-app/frontend/dist
   ```

4. Si hay migraciones SQL nuevas: subirlas a
   `~/time-qr-app/backend/db/migrations/` y aplicarlas a mano contra Neon
   (son idempotentes; crear un script con `pg` como los usados en deploys
   anteriores, tomando `DATABASE_URL` de `~/time-qr-app/backend/.env`).
5. `ssh timeqr-server 'systemctl --user restart timeqr.service'`
6. Verificar: `curl http://149.34.224.89:8087/api/time` y logs con
   `journalctl --user -u timeqr.service -n 30`.

Acceso SSH desde la maquina local: alias `timeqr-server` en `~/.ssh/config`
(clave `id_ed25519_deploy`).

Backups antes de cada update: tar de `~/time-qr-app` (sin node_modules) y
las carpetas `dist.prev`.

## Alternativa Docker (no es la que corre hoy)

El backend Nest sirve la API (`/api`) y el build estatico del frontend desde
el mismo proceso (ver `backend/src/config/setup-app.ts`), asi que todo el
proyecto corre en **un solo contenedor** detras del puerto 8087, mas un
contenedor de Postgres.

## 1. Subir el codigo al servidor

```bash
ssh usuario@IP_DEL_SERVIDOR
git clone <url-del-repo>.git time-qr
cd time-qr
```

Si el repo ya esta clonado, simplemente:

```bash
cd time-qr
git pull
```

## 2. Crear el `.env` de produccion

Docker Compose lee automaticamente un archivo `.env` en la raiz del repo
para resolver las variables `${...}` de `docker-compose.yml`. Copiar el
ejemplo y completar los valores reales (nunca commitear este archivo):

```bash
cp .env.example .env
nano .env
```

Variables clave a revisar/completar en el servidor:

- `APP_PORT=8087`
- `POSTGRES_PASSWORD` / `JWT_SECRET`: poner valores propios, no los de desarrollo.
- `FRONTEND_URL` y `BACKEND_URL`: la URL publica del servidor con el puerto
  asignado, por ejemplo `http://IP_DEL_SERVIDOR:8087` (las dos iguales, ya
  que frontend y backend viven en el mismo origen/puerto).
- `MP_MODE`, `MP_ACCESS_TOKEN`, `MP_PUBLIC_KEY`, `VITE_MP_PUBLIC_KEY`,
  `MP_WEBHOOK_SECRET`: credenciales de Mercado Pago si se van a probar pagos
  reales; dejar `MP_MODE=sandbox` y el resto vacio si no.
- `VITE_MP_PUBLIC_KEY` y `VITE_GEMINI_API_KEY` se usan en **build time** del
  frontend (Vite las incrusta en el bundle), por eso van tambien como
  `args` del build en `docker-compose.yml` ya configurado.

## 3. Build y levantar los contenedores

```bash
docker compose build
docker compose up -d
```

Esto levanta:

- `time-qr-db`: Postgres, con las migraciones de `backend/db/migrations`
  aplicadas automaticamente la primera vez que se crea el volumen.
- `time-qr-backend`: API + frontend, publicado en `http://IP_DEL_SERVIDOR:8087`.

Ver logs:

```bash
docker compose logs -f backend
```

## 4. Verificar

```bash
curl http://localhost:8087/api/time
```

Y desde un navegador: `http://IP_DEL_SERVIDOR:8087`.

## Actualizar un deploy existente

```bash
git pull
docker compose build backend
docker compose up -d backend
```

## Migraciones nuevas despues del primer deploy

`docker-entrypoint-initdb.d` solo corre en la creacion inicial del volumen
de Postgres. Si se agrega un archivo de migracion nuevo (por ejemplo
`backend/db/migrations/013_entrada_cancelada.sql`) y la base ya existia,
aplicarlo a mano:

```bash
docker compose exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  < backend/db/migrations/013_entrada_cancelada.sql
```

(repetir por cada archivo nuevo, en orden).

## Datos persistentes

- `time-qr-postgres`: datos de la base.
- `time-qr-uploads`: imagenes subidas (portadas de eventos, tickets).

Ambos son volumenes nombrados de Docker; sobreviven a `docker compose down`
(no a `docker compose down -v`).
