# syntax=docker/dockerfile:1
# Build:  docker build -t search-api ./apps/api
# Run:    docker run -p 4000:4000 -e DATABASE_URL=postgres://... search-api
FROM oven/bun:1 AS base
WORKDIR /app

# The app imports @repo/db as raw TypeScript (no build step in that
# package), so the workspace package has to be present at runtime.
FROM base AS deps
COPY package.json ./
COPY packages/db/package.json packages/db/
COPY apps/api/package.json apps/api/
# pnpm-style workspace manifest + lockfile for resolution
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN cd apps/api && bun install --frozen-lockfile || bun install

FROM base AS runtime
COPY --from=deps /app /app
COPY packages/db packages/db
COPY apps/api apps/api
ENV PORT=4000
EXPOSE 4000
WORKDIR /app/apps/api
CMD ["bun", "run", "src/index.ts"]
