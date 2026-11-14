# syntax=docker/dockerfile:1
# Build context: the repository root (npm workspaces share one lockfile).

# ---- Workspace manifests only, so dependency layers are cached until a package.json changes ----
FROM node:24-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

# ---- Production dependencies of the API and the shared package ----
FROM manifests AS deps
RUN npm ci --omit=dev --workspace @habit-shaper/api --workspace @habit-shaper/shared \
    --include-workspace-root=false --ignore-scripts --no-audit --no-fund

# ---- Runtime: Node 24 runs the TypeScript sources directly (type stripping), no build step ----
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=node:node /app ./
COPY --chown=node:node packages/shared/src packages/shared/src
COPY --chown=node:node apps/api/src apps/api/src
COPY --chown=node:node apps/api/drizzle apps/api/drizzle
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --start-period=10s --retries=12 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
# Waits for MySQL, applies pending migrations, then serves.
CMD ["node", "apps/api/src/index.ts"]

# ---- Test image: dev dependencies + tests, for `docker compose --profile test run --rm api-test` ----
FROM manifests AS test
RUN npm ci --workspace @habit-shaper/api --workspace @habit-shaper/shared \
    --include-workspace-root=false --ignore-scripts --no-audit --no-fund
COPY packages/shared/src packages/shared/src
COPY apps/api apps/api
CMD ["npm", "run", "test:integration", "--workspace", "@habit-shaper/api"]
