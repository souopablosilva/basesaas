FROM node:22-bookworm-slim AS base
ENV PNPM_HOME="/pnpm" \
    PATH="$PNPM_HOME:$PATH" \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@10.15.1 --activate
WORKDIR /app

FROM base AS tools
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps ./apps
COPY packages ./packages
COPY scripts ./scripts
COPY turbo.json ./
RUN pnpm install --frozen-lockfile

FROM tools AS build
ENV NODE_ENV=production \
    APP_URL=http://127.0.0.1:3000 \
    BETTER_AUTH_URL=http://127.0.0.1:3000 \
    BETTER_AUTH_SECRET=build-time-placeholder-not-a-runtime-secret \
    DATABASE_URL=postgres://saas:saas@127.0.0.1:5432/saas
RUN pnpm --filter @saas/web build

FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000
WORKDIR /app
RUN printf '%s\n' \
      '#!/bin/sh' \
      'export HOSTNAME=0.0.0.0' \
      'export PORT="${PORT:-3000}"' \
      'exec node apps/web/server.js' \
      > /entrypoint.sh && chmod 755 /entrypoint.sh \
    && addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs
COPY --from=build --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static
USER nextjs
EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
