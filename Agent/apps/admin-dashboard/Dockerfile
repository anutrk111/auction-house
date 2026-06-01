FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/admin-dashboard/package.json apps/admin-dashboard/
COPY libs/types/package.json libs/types/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @auction/admin-dashboard run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN npm install -g pnpm@9
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/admin-dashboard/.next ./.next
COPY --from=builder /app/apps/admin-dashboard/public ./public
COPY --from=builder /app/apps/admin-dashboard/package.json ./
COPY --from=builder /app/apps/admin-dashboard/next.config.js ./
COPY --from=builder /app/node_modules ./node_modules
USER nextjs
EXPOSE 3002
ENV NODE_ENV=production
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 CMD wget --no-verbose --tries=1 --spider http://localhost:3002/api/health || exit 1
CMD ["node_modules/.bin/next", "start", "-p", "3002"]
