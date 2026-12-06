FROM node:22-alpine AS base
RUN apk add --no-cache curl && npm install -g pnpm@12.21.0
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile --filter @civilion/api...

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN pnpm --filter @civilion/shared build && pnpm --filter @civilion/api build
RUN pnpm --filter @civilion/api --prod deploy /prod/api

FROM node:22-alpine AS runner
RUN apk add --no-cache curl
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=1949
ENV MEDIA_ROOT=/app/data/media

COPY --from=builder /prod/api/node_modules ./node_modules
COPY --from=builder /prod/api/package.json ./package.json
COPY --from=builder /prod/api/dist ./dist

RUN mkdir -p /app/data/media

EXPOSE 1949

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:1949/api/health || exit 1

CMD ["node", "dist/index.js"]
