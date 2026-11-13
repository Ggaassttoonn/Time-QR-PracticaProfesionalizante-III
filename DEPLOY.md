# Deploy en el servidor Linux (Docker Rootless - Sprint 6)

Puerto asignado para este proyecto: **8087**.

El backend Nest sirve la API (`/api`) y el build estatico del frontend desde
el mismo proceso (ver `backend/src/config/setup-app.ts`), por lo que la
aplicacion corre en **un contenedor** publicado en el puerto `8087` (HTTP,
detras del Nginx compartido del servidor que gestiona TLS/HTTPS) junto con su
contenedor `db` (PostgreSQL 16) y politica de reinicio `unless-stopped`.

## 1. Clonar el repositorio en el cupo de disco asignado

Conectarse al servidor por SSH y posicionarse dentro del directorio del cupo
de disco asignado para la materia (no en el home general):

```bash
ssh usuario@IP_DEL_SERVIDOR
cd /ruta/al/cupo
git clone https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III.git time-qr
cd time-qr
```

Si el repositorio ya esta clonado, actualizar siempre mediante `git pull`
despues de mergear el Pull Request correspondiente en `main`:

```bash
cd /ruta/al/cupo/time-qr
git pull origin main
```

## 2. Crear el `.env` en el servidor

Docker Compose lee automaticamente el archivo `.env` en la raiz del repositorio
para resolver las variables de `docker-compose.yml`. Copiar la plantilla y
ajustar los valores (nunca commitear `.env`):

```bash
cp .env.example .env
nano .env
```

Variables principales:

- `APP_PORT=8087` (puerto asignado en el servidor).
- `POSTGRES_PASSWORD` / `JWT_SECRET`: definir secretos propios para el entorno.
- `MP_MODE=sandbox`: mantener en modo `sandbox` para pruebas sin procesar pagos reales.
- `FRONTEND_URL` / `BACKEND_URL`: URL publica asignada en el Nginx compartido del servidor.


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
