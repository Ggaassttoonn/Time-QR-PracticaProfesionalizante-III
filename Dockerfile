# Monorepo npm workspaces: un solo lockfile en la raiz para frontend/ y
# backend/. El backend Nest sirve la API y el build estatico del frontend
# en el mismo proceso (ver backend/src/config/setup-app.ts -> serveFrontend).
# Build en una sola etapa y un unico RUN para no exceder el cupo de 1,5 GB
# de Docker rootless en el servidor (/dev/loop).

FROM node:20-alpine
WORKDIR /app

ARG VITE_MP_PUBLIC_KEY
ARG VITE_GEMINI_API_KEY
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_MP_PUBLIC_KEY=$VITE_MP_PUBLIC_KEY
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID

COPY package.json package-lock.json ./
COPY backend/ ./backend/
COPY frontend/ ./frontend/

RUN --mount=type=tmpfs,target=/root/.npm \
    --mount=type=tmpfs,target=/tmp \
    npm ci --no-audit --no-fund && \
    npm run build -w frontend && \
    npm run build -w backend && \
    npm prune --omit=dev --workspace=backend --include-workspace-root && \
    rm -rf frontend/src frontend/public backend/src backend/test

ENV NODE_ENV=production
WORKDIR /app/backend

RUN mkdir -p uploads

EXPOSE 3000
CMD ["node", "dist/main"]

