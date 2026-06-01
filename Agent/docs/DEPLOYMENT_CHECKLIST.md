# Deployment Checklist

---

## 1. Local Development Setup

### Prerequisites
- [ ] Node.js 18+ (LTS)
- [ ] pnpm (recommended) or npm
- [ ] PostgreSQL 15+
- [ ] Redis 7+
- [ ] Docker & Docker Compose
- [ ] Go 1.18+ (if auction engine in Go)
- [ ] Flutter SDK 3.x (for mobile apps)
- [ ] Git

### Step-by-Step Local Setup

```bash
# 1. Clone repository
git clone https://github.com/yourorg/auction-platform.git
cd auction-platform

# 2. Install root dependencies
pnpm install

# 3. Copy environment files
cp apps/backend/.env.example apps/backend/.env
cp apps/buyer-web/.env.example apps/buyer-web/.env
# (repeat for all apps)

# 4. Start required services (PostgreSQL, Redis)
docker compose up -d postgres redis

# 5. Run database migrations
cd apps/backend
pnpm run prisma:migrate   # if using Prisma
# OR
pnpm run typeorm:migrate   # if using TypeORM

# 6. Seed database with sample data
pnpm run db:seed

# 7. Start backend API
pnpm run start:dev

# 8. Start frontend apps
cd apps/buyer-web && pnpm run dev   # port 3000
cd apps/seller-dashboard && pnpm run dev   # port 3001
cd apps/admin-dashboard && pnpm run dev   # port 3002
```

---

## 2. Docker Setup

### Docker Compose for Local Development

```yaml
# docker-compose.yml (base)
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: auction_platform
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass redis_pass_123
    ports:
      - '6379:6379'

  opensearch:
    image: opensearchproject/opensearch:2.x
    environment:
      OPENSEARCH_INITIAL_ADMIN_PASSWORD: Admin@123
      DISABLE_SECURITY_PLUGIN: true
    ports:
      - '9200:9200'
      - '9600:9600'

volumes:
  pgdata:
```

### Docker Build Commands

```bash
# Build all services
docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# Build individual service
docker build -t auction-backend:latest -f apps/backend/Dockerfile .
docker build -t auction-buyer-web:latest -f apps/buyer-web/Dockerfile .
```

---

## 3. Database Migration Steps

### Prisma (if selected)
```bash
# Create migration
cd apps/backend
pnpm prisma:migrate:dev --name add_users_table

# Apply to production
pnpm prisma:migrate:deploy

# Generate Prisma client
pnpm prisma:generate

# Reset database (dev only)
pnpm prisma:reset
```

### TypeORM (if selected)
```bash
# Generate migration
cd apps/backend
pnpm typeorm:migration:generate src/migrations/AddUsersTable

# Run migrations
pnpm typeorm:migration:run

# Revert last migration
pnpm typeorm:migration:revert
```

### Migration Checklist
- [ ] Backup production database before migration
- [ ] Test migration on staging first
- [ ] Run `ANALYZE` after migration for query performance
- [ ] Verify indexes are created
- [ ] Check for locking issues during migration
- [ ] Have rollback script ready

---

## 4. Redis Setup

### Local
```bash
# Install Redis
# Windows: Use WSL or Docker
docker run -d -p 6379:6379 --name redis -e REDIS_PASSWORD=redis_pass_123 redis:7-alpine
```

### Production (AWS ElastiCache)
- [ ] Create Redis cluster in VPC
- [ ] Enable encryption in-transit and at-rest
- [ ] Set up password/auth token
- [ ] Configure security groups (only app servers)
- [ ] Enable auto-failover for Multi-AZ
- [ ] Set appropriate parameter group
- [ ] Monitor memory usage (set maxmemory-policy: allkeys-lru)

---

## 5. Environment Variable Checklist

### Before Deployment, Verify:
- [ ] `DATABASE_URL` points to production database
- [ ] `REDIS_URL` points to production Redis with password
- [ ] `JWT_SECRET` and `JWT_REFRESH_SECRET` are strong random values
- [ ] `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are production keys
- [ ] `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are production IAM credentials
- [ ] `AWS_REGION` is `ap-south-1`
- [ ] `AWS_S3_BUCKET_NAME` is production bucket
- [ ] `OPENAI_API_KEY` is production API key
- [ ] `GOOGLE_MAPS_API_KEY` is restricted production key
- [ ] `NODE_ENV` is `production`
- [ ] `CORS_ORIGIN` lists exact production domains
- [ ] `WEB_APP_URL`, `SELLER_APP_URL`, `ADMIN_APP_URL` are correct production URLs
- [ ] `API_BASE_URL` is `https://api.auctionplatform.com/v1`
- [ ] All SMTP/notification credentials are production-ready
- [ ] `ENCRYPTION_KEY` is set in production
- [ ] `LOG_LEVEL` is `info` or `warn`
- [ ] `SENTRY_DSN` is set for error tracking
- [ ] Rate limiting is configured for production traffic

---

## 6. Build Commands

### Backend (NestJS)
```bash
cd apps/backend
pnpm install
pnpm run build          # Compile TypeScript
pnpm run prisma:generate  # Generate Prisma client
pnpm run test           # Run unit tests
pnpm run test:e2e       # Run integration tests
```

### Buyer Website (Next.js)
```bash
cd apps/buyer-web
pnpm install
pnpm run build          # Build for production
pnpm run start          # Start production server
```

### Seller Dashboard (Next.js)
```bash
cd apps/seller-dashboard
pnpm install
pnpm run build
pnpm run start
```

### Admin Dashboard (Next.js)
```bash
cd apps/admin-dashboard
pnpm install
pnpm run build
pnpm run start
```

### Buyer Mobile (Flutter)
```bash
cd apps/buyer-mobile
flutter pub get
flutter build apk --release        # Android
flutter build ios --release        # iOS
```

### Investigator Mobile (Flutter)
```bash
cd apps/investigator-mobile
flutter pub get
flutter build apk --release        # Android
flutter build ios --release        # iOS
```

### Auction Engine (if Go)
```bash
cd apps/auction-engine
go build -o auction-engine .
```

---

## 7. Test Commands

```bash
# Run all backend tests
cd apps/backend
pnpm run test            # Unit tests
pnpm run test:e2e        # E2E tests
pnpm run test:cov        # Coverage

# Run frontend tests
cd apps/buyer-web
pnpm run test            # Vitest/Jest

# Run Flutter tests
cd apps/buyer-mobile
flutter test

# Run integration tests
pnpm run test:integration   # From root (requires all services up)

# Lint checks
pnpm run lint            # All apps
pnpm run format:check    # Prettier check
```

### Test Coverage Requirements (for merge)
- [ ] Unit tests: min 80% coverage
- [ ] Integration tests: all API endpoints tested
- [ ] E2E tests: critical user flows
- [ ] No failing tests in CI

---

## 8. Deployment Steps

### Production Architecture
```
Cloudflare (CDN/WAF)
  |
  +---> https://auctionplatform.com ---------> Next.js (Buyer Web) [ECS/K8s]
  +---> https://seller.auctionplatform.com ---> Next.js (Seller) [ECS/K8s]
  +---> https://admin.auctionplatform.com ----> Next.js (Admin) [ECS/K8s]
  +---> https://api.auctionplatform.com ------> NestJS (Backend) [ECS/K8s]
  |        |
  |        +-> PostgreSQL RDS [Multi-AZ]
  |        +-> Redis ElastiCache [Multi-AZ]
  |        +-> OpenSearch [Managed]
  |        +-> S3 [ap-south-1]
  |        +-> AWS KMS
  |        +-> WebSocket [Auction Engine]
  |
  +---> Static assets: CloudFront -> S3
```

### Step-by-Step Production Deployment

```bash
# 1. Pre-deployment checks
# Run full test suite
pnpm run test
pnpm run test:e2e

# Run security audit
pnpm audit

# 2. Build all apps
# (see build commands above)

# 3. Run database migrations
cd apps/backend
pnpm prisma:migrate:deploy

# 4. Deploy backend
# Option A: ECS
aws ecs update-service --cluster production --service backend --force-new-deployment

# Option B: K8s
kubectl apply -f k8s/backend-deployment.yaml
kubectl rollout status deployment/backend

# 5. Deploy frontend apps
aws ecs update-service --cluster production --service buyer-web --force-new-deployment
aws ecs update-service --cluster production --service seller-dashboard --force-new-deployment
aws ecs update-service --cluster production --service admin-dashboard --force-new-deployment

# 6. Deploy mobile apps
# Submit to Play Store / App Store
cd apps/buyer-mobile
flutter build apk --release
# Upload to Play Console

# 7. Run post-deployment health checks
curl https://api.auctionplatform.com/v1/health
curl https://auctionplatform.com/api/health

# 8. Clear CDN cache (if needed)
aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*"

# 9. Monitor logs
aws logs tail /ecs/backend --follow
```

---

## 9. Health Check Endpoints

| Endpoint | Purpose | Expected Response | Service |
|----------|---------|------------------|---------|
| `GET /v1/health` | Basic health | `{ "status": "ok", "timestamp": "ISO8601" }` | Backend API |
| `GET /v1/health/db` | Database connectivity | `{ "status": "ok", "dbLatencyMs": 5 }` | Backend API |
| `GET /v1/health/redis` | Redis connectivity | `{ "status": "ok", "redisLatencyMs": 2 }` | Backend API |
| `GET /v1/health/s3` | S3 access check | `{ "status": "ok", "bucket": "name" }` | Backend API |
| `GET /v1/health/razorpay` | Razorpay API check | `{ "status": "ok" }` | Backend API |
| `GET /health` | Auction engine health | `{ "status": "ok", "activeConnections": 5 }` | Auction Engine |
| `GET /api/health` | Frontend health | `{ "status": "ok" }` | All Next.js apps |
| `GET /v1/health/ready` | Readiness probe | `{ "status": "ok", "services": ["db","redis","s3"] }` | Backend API |

---

## 10. Rollback Steps

### Database Rollback
```bash
# Prisma
cd apps/backend
pnpm prisma:migrate:deploy   # Revert to previous migration version

# TypeORM
pnpm typeorm:migration:revert
```

### Backend Rollback
```bash
# ECS: Redeploy previous task definition
aws ecs update-service --cluster production --service backend \
  --task-definition auction-backend:previous_version

# K8s: Rollback deployment
kubectl rollout undo deployment/backend
kubectl rollout status deployment/backend
```

### Frontend Rollback
```bash
# ECS: Same as backend rollback
aws ecs update-service --cluster production --service buyer-web \
  --task-definition auction-buyer-web:previous_version

# Or revert CloudFront to previous origin
```

### Full System Rollback
```bash
# 1. Set maintenance mode
kubectl apply -f k8s/maintenance-ingress.yaml

# 2. Revert database
pnpm prisma:migrate:deploy --to previous_migration

# 3. Redeploy previous containers
# (use ECS or K8s rollback)

# 4. Verify health

# 5. Disable maintenance mode
kubectl delete -f k8s/maintenance-ingress.yaml
```

---

## 11. Common Hosting Errors and Fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `ECONNREFUSED` on database | DB not reachable | Check security groups; verify `DATABASE_URL` |
| `ETIMEOUT` on Redis | Redis not reachable | Check VPC routing; verify `REDIS_URL` |
| `JWT_EXPIRED` | Token expired | Implement refresh token flow; check `JWT_EXPIRES_IN` |
| `Razorpay signature mismatch` | Invalid webhook signature | Verify `RAZORPAY_WEBHOOK_SECRET` matches dashboard |
| `S3 AccessDenied` | IAM permissions | Check S3 bucket policy and IAM role permissions |
| `CORS error` | CORS origin not allowed | Add domain to `CORS_ORIGIN` |
| `429 Too Many Requests` | Rate limit hit | Adjust `RATE_LIMIT_MAX`; check for DDoS |
| `500 Internal Server Error` | General server error | Check logs; enable Sentry for stack traces |
| `ECONNRESET` (WebSocket) | Connection dropped | Implement reconnection logic; check load balancer timeout |
| `Database connection limit` | Too many connections | Increase `max_connections`; implement connection pooling (PgBouncer) |
| `PrismaClientInitializationError` | Prisma engine mismatch | `pnpm prisma:generate` for correct platform |
| `Build failed: Cannot find module` | Missing dependencies | Run `pnpm install` and clear cache |
| `Flutter build failed: Gradle error` | Android SDK issues | Check `flutter doctor`; install missing SDK components |
| `K8s ImagePullBackOff` | Container image not found | Check image tag; verify ECR/GCR registry access |
| `K8s CrashLoopBackOff` | App crashes on start | Check `kubectl logs`; verify env vars |
| `SSL/TLS handshake failed` | Certificate issue | Check Cloudflare/ACM certificate; ensure TLS 1.3 support |
| `Rate limit on OpenAI` | Too many AI requests | Implement request queuing; set `OPENAI_RATE_LIMIT` |
| `Aadhaar verification failed` | Invalid OTP/API | Check Aadhaar API credentials; handle gracefully |
| `PDF generation timeout` | Large documents | Optimize PDF generation; increase Lambda timeout |

---

## 12. Monitoring & Alerts

### Setup
- [ ] Enable CloudWatch/DataDog for all services
- [ ] Set up Sentry for error tracking
- [ ] Configure uptime monitoring (Pingdom/StatusCake)
- [ ] Set up database performance monitoring (pgBadger/RDS Performance Insights)
- [ ] Configure Redis monitoring (ElastiCache metrics)
- [ ] Set up API latency alerts (>500ms p95)
- [ ] Set up error rate alerts (>1% error rate)
- [ ] Configure disk space alerts (80% full)
- [ ] Set up security alerts (WAF, GuardDuty)

### Daily/Weekly Operations
- [ ] Review error logs daily
- [ ] Check database performance weekly
- [ ] Review fraud alerts daily
- [ ] Verify backup completion
- [ ] Check SSL certificate expiry
- [ ] Review Cloudflare analytics

### Backup & Recovery
- [ ] Automated daily database backups (RDS automated)
- [ ] Weekly manual snapshots
- [ ] S3 versioning enabled
- [ ] Backup restoration test monthly
- [ ] Disaster recovery plan documented
- [ ] RTO: 4 hours, RPO: 1 hour

### Security Scanning
- [ ] Weekly vulnerability scan
- [ ] Monthly dependency audit (`pnpm audit`)
- [ ] Quarterly penetration testing
- [ ] Annual security compliance review
- [ ] Continuous SAST/DAST scanning in CI/CD

---

## 13. Go-Live Checklist

### Final Verification Before Launch
- [ ] All environment variables set in production
- [ ] Database migrations applied successfully
- [ ] SSL certificates valid (TLS 1.3)
- [ ] Cloudflare WAF configured and active
- [ ] Rate limiting configured
- [ ] DDoS protection enabled
- [ ] Monitoring and alerts active
- [ ] Backup configuration verified
- [ ] Rollback plan documented and tested
- [ ] Load testing completed (target: 1000 concurrent users)
- [ ] Security audit passed
- [ ] Compliance check (DPDP, RERA) passed
- [ ] Razorpay webhook configured
- [ ] SMS/WhatsApp/Email provider configured
- [ ] Push notifications configured (FCM/APNS)
- [ ] Mobile apps approved in stores (if applicable)
- [ ] CDN invalidation tested
- [ ] Database connection pooling configured
- [ ] Logging and error tracking verified
- [ ] All team members have access to monitoring dashboards
- [ ] Runbook created for common incidents
- [ ] Support team trained
