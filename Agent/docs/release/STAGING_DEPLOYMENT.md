# Staging Deployment

## Infrastructure Assumptions

- Docker & Docker Compose available on staging host
- PostgreSQL 16 and Redis 7 managed via Docker
- Environment variables set via `.env` or orchestration secrets
- Staging URL: `https://staging.auctionplatform.com`
- API: `https://staging-api.auctionplatform.com/v1`

## Required Environment Variables

See `docs/ENVIRONMENT_MAP.md` for full list. Key vars:

| Variable | Staging Value |
|----------|--------------|
| `DATABASE_URL` | `postgresql://user:pass@staging-db:5432/auction_platform` |
| `REDIS_URL` | `redis://:pass@staging-redis:6379` |
| `JWT_SECRET` | Staging-specific random secret |
| `RAZORPAY_KEY_ID` | Razorpay test mode key |
| `NODE_ENV` | `staging` |
| `LOG_LEVEL` | `debug` |

## Migration Steps

```bash
# 1. Backup staging database
pg_dump -U auction -h staging-db auction_platform > backup_$(date +%Y%m%d).sql

# 2. Apply Prisma migrations
pnpm --filter backend run prisma:migrate:deploy

# 3. Generate Prisma client
pnpm --filter backend run prisma:generate

# 4. Seed if needed
pnpm --filter backend run prisma:seed
```

## Deployment Steps

```bash
# 1. Pull latest code
git checkout develop && git pull

# 2. Build & start via Docker Compose
docker compose -f docker-compose.yml -f docker-compose.dev.yml build
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# 3. Run smoke tests
node scripts/smoke-test.mjs

# 4. Verify health
curl https://staging-api.auctionplatform.com/v1/health
curl https://staging-api.auctionplatform.com/v1/health/db
curl https://staging-api.auctionplatform.com/v1/health/ready
```

## Health Checks

| Check | Endpoint | Expected |
|-------|----------|----------|
| Backend | `GET /v1/health` | `{"status":"ok"}` |
| Database | `GET /v1/health/db` | `{"status":"ok","dbLatencyMs":<50}` |
| Readiness | `GET /v1/health/ready` | `{"status":"ok","services":["db"]}` |
| Buyer Web | HTTP 200 on `/` | Page loads |
| Seller Dashboard | HTTP 200 on `/` | Page loads |
| Admin Dashboard | HTTP 200 on `/` | Page loads |
