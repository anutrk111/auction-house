# Pre-Production Security Gate — Auction House Platform

## Purpose
Define gating criteria that must pass before any deploy to staging or production.

---

## Gate Criteria

### 1. Static Analysis
- [x] `pnpm --filter backend run build` — 0 errors
- [x] `pnpm --filter backend run lint` — 0 errors (warnings reviewed)
- [x] Buyer-web, seller-web, admin-web builds — 0 errors

### 2. Unit Tests
- [x] `pnpm --filter backend run test` — all passing (66+ tests)
- [ ] Security-specific tests added (auth suspension, fraud ownership, KYC consent, payment verification, prompt-injection guard)
- [ ] Coverage on critical modules ≥ 80%: auth, kyc, bids, payments, fraud, ai

### 3. E2E Tests
- [ ] `pnpm --filter backend run test:e2e` — all passing (requires PostgreSQL + Redis)
- [ ] Critical flows covered: register → KYC → auction → bid → payment

### 4. Dependency Audit
- [ ] `pnpm audit` — 0 critical/high vulnerabilities
- [ ] OSS license scan — no GPL/AGPL dependencies in production bundles
- [ ] `package.json` — no pinned versions with known CVEs

### 5. Secrets & Configuration
- [ ] `.env.example` documented with all required vars
- [ ] No secrets in `.env` committed to repo
- [ ] `ARGON2_SECRET`, `JWT_SECRET`, `ENCRYPTION_KEY` are strong (≥ 32 chars, random)
- [ ] `NODE_ENV=production` set in production env
- [ ] `OPENAI_API_KEY` set only if AI module is active
- [ ] `RAZORPAY_KEY_SECRET` set; `verifySignature` will fail-closed if missing

### 6. Database
- [ ] Prisma migrations generated and applied
- [ ] `ai_agent_logs`, `fraud_scores`, `fraud_events`, `audit_logs` tables exist
- [ ] TTL/index on `audit_logs` and `ai_agent_logs` for data retention

### 7. Network Security
- [ ] TLS enforced (HTTPS only)
- [ ] CORS `CORS_ORIGIN` set to production domain(s)
- [ ] WebSocket `WS_CORS_ORIGIN` set to production domain(s)
- [ ] `Content-Security-Policy` reviewed for production assets
- [ ] `Strict-Transport-Security` preload ready

### 8. Operational Readiness
- [ ] Rate limiting configured: `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`
- [ ] Health check endpoint (`GET /v1/health`) returns OK
- [ ] Logging level set to `warn` in production (or `debug` gated)
- [ ] Error monitoring (e.g. Sentry) configured
- [ ] Backup strategy for PostgreSQL and Redis

### 9. Compliance Checks
- [ ] DPDP consent recorded for all users with stored PII
- [ ] PAN/Aadhaar encryption keys rotated (if manual rotation is supported)
- [ ] Privacy policy URL configured in frontend
- [ ] Grievance officer contact info available

### 10. Manual Review
- [ ] Throttle testing: verify 429 responses with expected headers
- [ ] Role escalation test: buyer → admin endpoint returns 403
- [ ] Token replay: expired/revoked token returns 401
- [ ] Data minimisation: no endpoint returns raw PAN/Aadhaar
- [ ] AI safety: prompt injection attempts return safe fallback

---

## Deployment Checklist

Pre-Production Gate requires **all criteria checked** before deploy.

## Post-Deployment Verification

1. Monitor HTTP 4xx/5xx rates in first hour
2. Verify WebSocket connections from production domain
3. Test a full auction lifecycle end-to-end
4. Verify admin can access fraud dashboard
5. Verify AI chat responds within expected latency
6. Run penetration test on production-like environment
