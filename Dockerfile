# ==============================================================================
# ARCHIVO: Dockerfile
# FUNCION: Construye la imagen Docker de produccion del proyecto Time QR.
# COMO FUNCIONA:
#   1. Parte de Node 20 Alpine e instala solo dependencias de produccion del backend.
#   2. Copia los builds precompilados (backend/dist y frontend/dist) y las migraciones SQL.
#   3. Un unico contenedor NestJS sirve tanto la API (/api/*) como la SPA estatica.
# ==============================================================================
# Dockerfile para cupo estricto de 1.5 GB en el servidor.
# Copia los dist pre-compilados y solo instala las dependencias de produccion del backend.
# Tamano de la imagen: ~300 MB (medido). La construccion tarda varios minutos, no segundos.

FROM node:20-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

# Solo las dependencias del workspace backend: el runtime no usa herramientas
# ni librerias del frontend (react, rolldown, oxlint, lightningcss, gsap...).
RUN npm ci -w backend --omit=dev --no-audit --no-fund && \
    find node_modules \( -name "*.map" -o -name "*.d.ts" -o -iname "*.md" -o -iname "LICENSE*" -o -iname "CHANGELOG*" \) -delete && \
    rm -rf /root/.npm /tmp/*

COPY backend/dist ./backend/dist
COPY backend/db ./backend/db
COPY frontend/dist ./frontend/dist

WORKDIR /app/backend
RUN mkdir -p uploads

EXPOSE 3000
CMD ["node", "dist/main"]
