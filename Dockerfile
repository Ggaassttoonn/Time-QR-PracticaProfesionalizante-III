# Multi-stage Dockerfile ultraliviano adaptado al limite estricto de 1.5 GB.
# Si frontend/dist y backend/dist ya existen (generados localmente), el build
# no instala herramientas pesadas (TypeScript, Jest, ESLint, Vite) en el servidor.
# Si no existen, los compila en la etapa builder y luego descarta todo lo innecesario.
# Imagen final resultante: < 220 MB (consumo minimo de disco y RAM).

FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_MP_PUBLIC_KEY
ARG VITE_GEMINI_API_KEY
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_MP_PUBLIC_KEY=$VITE_MP_PUBLIC_KEY
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
COPY backend/ ./backend/
COPY frontend/ ./frontend/

RUN if [ ! -f backend/dist/main.js ] || [ ! -f frontend/dist/index.html ]; then \
      npm ci --no-audit --no-fund && \
      npm run build -w frontend && \
      npm run build -w backend && \
      rm -rf /root/.npm /tmp/*; \
    fi

# Etapa final de ejecucion: solo dependencias de produccion y archivos compilados
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json

RUN npm ci --omit=dev --no-audit --no-fund && \
    rm -rf /root/.npm /tmp/*

COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/db ./backend/db
COPY --from=builder /app/frontend/dist ./frontend/dist

WORKDIR /app/backend
RUN mkdir -p uploads

EXPOSE 3000
CMD ["node", "dist/main"]
