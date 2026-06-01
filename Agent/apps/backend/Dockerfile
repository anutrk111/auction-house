FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json apps/backend/
COPY libs/types/package.json libs/types/
COPY libs/utils/package.json libs/utils/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter backend run build
RUN pnpm --filter backend run prisma:generate

FROM node:20-alpine AS runner
WORKDIR /app
RUN npm install -g pnpm@9
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nestjs
COPY --from=builder /app/apps/backend/dist ./dist
COPY --from=builder /app/apps/backend/prisma ./prisma
COPY --from=builder /app/apps/backend/package.json ./
COPY --from=builder /app/pnpm-lock.yaml ./
COPY --from=builder /app/pnpm-workspace.yaml ./
COPY --from=builder /app/libs ./libs
RUN pnpm install --frozen-lockfile --prod
RUN pnpm --filter backend run prisma:generate
USER nestjs
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 CMD wget --no-verbose --tries=1 --spider http://localhost:4000/v1/health || exit 1
CMD ["node", "dist/main"]
