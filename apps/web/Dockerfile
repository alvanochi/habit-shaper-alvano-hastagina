# syntax=docker/dockerfile:1
# Build context: the repository root (npm workspaces share one lockfile).

# ---- Build the static SPA ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --workspace @habit-shaper/web --workspace @habit-shaper/shared \
    --include-workspace-root=false --no-audit --no-fund
COPY packages/shared/src packages/shared/src
COPY apps/web apps/web
RUN npm run build --workspace @habit-shaper/web

# ---- Serve it with nginx, which also proxies /api to the API container ----
FROM nginx:1.30-alpine AS runtime
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=5s --timeout=3s --retries=12 \
  CMD wget -qO- http://127.0.0.1/healthz > /dev/null || exit 1
