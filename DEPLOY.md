# Deploy en el servidor Linux (Docker Rootless - Sprint 6)

Puerto asignado para este proyecto: **8087**.

El backend Nest sirve la API (`/api`) y el build estatico del frontend desde
el mismo proceso (ver `backend/src/config/setup-app.ts`), por lo que la
aplicacion corre en **un contenedor** publicado en el puerto `8087` (HTTP,
detras del Nginx compartido del servidor que gestiona TLS/HTTPS) junto con su
contenedor `db` (PostgreSQL 16) y politica de reinicio `unless-stopped`.

### Adaptacion al limite de 1.5 GB de disco
El cupo asignado al usuario es de 1.5 GB. Para garantizar que nunca se supere:
- El build de frontend y backend se compila localmente y se versiona en `dist/`.
- El `Dockerfile` utiliza una imagen runner que solo instala dependencias de produccion (`npm ci --omit=dev`), reduciendo el tamano del contenedor a menos de 220 MB.
- Las migraciones SQL se aplican automaticamente al iniciar el backend (`auto-migrate.ts`).
- Se configuro rotacion de logs en `docker-compose.yml` (maximo 20 MB por servicio).

---

## 1. Conectarse al servidor

Si el puerto SSH (5973) esta bloqueado por el firewall de la red, ingresar mediante el portal web de Apache Guacamole:
👉 **https://149.34.224.89/guacamole/**

Ingresar con el usuario asignado (`riquelazula`) y abrir la terminal.

## 2. Clonar o actualizar el repositorio

Si es la primera vez:
```bash
git clone https://github.com/Ggaassttoonn/Time-QR-PracticaProfesionalizante-III.git time-qr
cd time-qr
```

Si el repositorio ya esta clonado:
```bash
cd time-qr
git pull origin main
```

## 3. Configurar el archivo `.env`

Copiar `.env.example` si no existe:
```bash
cp .env.example .env
nano .env
```

> **IMPORTANTE:** Dejar la variable `DATABASE_URL` comentada en el `.env` del servidor para que Docker se conecte automaticamente al contenedor interno `db:5432`. El backend cuenta ademas con auto-deteccion para corregir cualquier `localhost:5433` residual.

## 4. Build y levantar los contenedores

```bash
docker compose build backend
docker compose up -d
```

Esto levanta:
- `time-qr-db`: Postgres 16 en modo bajo consumo de memoria.
- `time-qr-backend`: API + Frontend en puerto 8087 con migraciones automaticas.

Ver logs en tiempo real:
```bash
docker compose logs -f backend
```

## 5. Verificar

En la consola del servidor:
```bash
curl http://localhost:8087/api/time
```

Y desde un navegador: `http://149.34.224.89:8087` (o a traves del proxy de la facultad).
