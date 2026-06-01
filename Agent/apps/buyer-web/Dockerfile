FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@9
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/buyer-web/package.json apps/buyer-web/
COPY libs/types/package.json libs/types/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @auction/buyer-web run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN npm install -g pnpm@9
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/apps/buyer-web/.next ./.next
COPY --from=builder /app/apps/buyer-web/public ./public
COPY --from=builder /app/apps/buyer-web/package.json ./
COPY --from=builder /app/apps/buyer-web/next.config.js ./
COPY --from=builder /app/node_modules ./node_modules
USER nextjs
EXPOSE 3000
ENV NODE_ENV=production
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1
CMD ["node_modules/.bin/next", "start", "-p", "3000"]
