# Monorepo npm workspaces: un solo lockfile en la raiz para frontend/ y
# backend/. El backend Nest sirve la API y el build estatico del frontend
# en el mismo proceso (ver backend/src/config/setup-app.ts -> serveFrontend).

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci

FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_MP_PUBLIC_KEY
ARG VITE_GEMINI_API_KEY
ENV VITE_MP_PUBLIC_KEY=$VITE_MP_PUBLIC_KEY
ENV VITE_GEMINI_API_KEY=$VITE_GEMINI_API_KEY
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY backend/ ./backend/
COPY frontend/ ./frontend/
RUN npm run build -w frontend && npm run build -w backend

FROM node:20-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --omit=dev --workspace=backend --include-workspace-root

FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/backend

COPY --from=prod-deps /app/node_modules /app/node_modules
COPY --from=build /app/backend/dist ./dist
COPY backend/package.json ./package.json
COPY --from=build /app/frontend/dist ../frontend/dist

RUN mkdir -p uploads

EXPOSE 3000
CMD ["node", "dist/main"]
