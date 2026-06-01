# Security Review Report — Auction House Platform

## Scope
Full-stack review of `apps/backend/`, `apps/buyer-web/`, `apps/seller-web/`, `apps/admin-web/`. Mobile apps excluded (Flutter SDK unavailable).

## Methodology
- Code-level audit across auth, KYC, payments, auctions, bids, disputes, AI, fraud, common modules.
- Focus: India-first compliance (DPDP, RERA), OWASP Top 10, data minimisation, role enforcement.

---

## Findings Summary

| Severity | Open | Fixed | Description |
|----------|------|-------|-------------|
| CRITICAL | 0 | 2 | OTP/biometric/refresh suspension bypass; Razorpay fail-open |
| CRITICAL | 0 | 1 | Fraud GET /scores/:userId no ownership check |
| HIGH | 0 | 5 | KYC consent enforcement; bid role bypass; signed URL access; WebSocket CORS; KYC audit log |
| MEDIUM | 0 | 3 | Fraud service role query; Register DTO missing; rate-limiting missing |
| LOW | 0 | 2 | Debug logging in production; CSP headers improvement |

## Detailed Findings

### CRITICAL — Auth suspension bypass (FIXED)
- **Files**: `auth.service.ts`, `jwt.strategy.ts`
- **Before**: `login()` checked suspension/lock, but `refresh()`, OTP-login, biometric-login did not.
- **Fix**: Added `assertUserCanAuthenticate()` helper; applied to all token-issuing flows. `jwt.strategy.ts` validate() also checks suspension/lock.

### CRITICAL — Razorpay fail-open (FIXED)
- **File**: `razorpay.service.ts`
- **Before**: `verifySignature()` and `verifyWebhookSignature()` returned `true` when env secret was missing.
- **Fix**: Fail-closed in production (`return false`). Dev/test falls back to skip with warning.

### CRITICAL — Fraud score no ownership check (FIXED)
- **File**: `fraud.controller.ts`
- **Before**: `GET /scores/:userId` allowed any buyer/seller to query any userId.
- **Fix**: Non-admin users can only see their own score.

### HIGH — KYC consent not enforced (FIXED)
- **File**: `kyc.service.ts`
- **Before**: `consentDpdp` was accepted and stored but not enforced as required.
- **Fix**: Reject KYC submission if `consentDpdp !== true`.

### HIGH — Bid placement from restricted roles (FIXED)
- **File**: `bids.service.ts`
- **Before**: Only admin/super_admin were blocked from bidding.
- **Fix**: Also block `support` and `investigator` roles.

### HIGH — Property signed URL without access check (FIXED)
- **File**: `properties.service.ts`
- **Before**: `getDocumentSignedUrl` accepted any authenticated user's userId but only verified seller ownership; no buyer access path.
- **Fix**: Full access check — admin, owner, or buyer with deposit/winning bid.

### HIGH — WebSocket CORS `origin: '*'` with credentials (FIXED)
- **File**: `auction.gateway.ts`
- **Before**: `cors: { origin: '*', credentials: true }` — dangerous combo disallowed by browsers but risky in server config.
- **Fix**: Use `process.env.WS_CORS_ORIGIN` comma-separated list, fallback to localhost.

### HIGH — KYC verify/reject no audit log (FIXED)
- **File**: `kyc.service.ts`
- **Before**: No audit trail for admin verify/reject actions.
- **Fix**: Write `auditLog` record on every verify/reject.

### MEDIUM — Fraud service role query (FIXED)
- **File**: `fraud.service.ts`
- **Before**: `include: { user: { select: { role: true } } }` — role is a relation, not a scalar.
- **Fix**: `include: { user: { select: { role: { select: { name: true } } } } }`.

### MEDIUM — Missing Register DTO (FIXED)
- **File**: `auth/dto/register.dto.ts` (new)
- **Before**: `@Body() body: any` accepted unvalidated input.
- **Fix**: Created `RegisterDto` with class-validator decorators; whitelist + forbidNonWhitelisted from ValidationPipe provides server-side validation.

### MEDIUM — Missing rate limiting (FIXED)
- **File**: `common/rate-limiter.middleware.ts` (new)
- **Before**: No global rate limiting.
- **Fix**: Added in-memory sliding-window rate limiter; configured via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX` env vars.

### LOW — Security headers (FIXED)
- **File**: `main.ts`
- **Before**: No explicit security headers.
- **Fix**: Added HSTS, X-Frame-Options, X-Content-Type-Options, X-XSS-Protection, CSP, Referrer-Policy, Permissions-Policy.

### LOW — Debug token logging in non-production (FIXED)
- **File**: `auth.service.ts`
- **Before**: OTP and password-reset tokens logged unconditionally.
- **Fix**: Gated behind `NODE_ENV !== 'production'`.

---

## Endpoints Verified Safe

| Endpoint | Reason |
|----------|--------|
| Auth register | Terms + DPDP consent required, role restricted |
| Auth login/refresh/OTP/biometric | Suspension + lock check enforced |
| Bid placement | KYC verified, role-checked, deposit-checked, seller-blocked |
| Auction status changes | Admin/super_admin only |
| Payment verification | Fail-closed in production |
| Fraud scores | Ownership-enforced for non-admins |
| AI chat | Prompt-injection guard, input truncated |
| AI document check | Ownership-validated for sellers |
| AI listing suggestions | Ownership-validated for sellers |
| File uploads | MIME type + size validated |
| KYC data returned | Last-4 masking, no raw PAN/Aadhaar exposed |
| Dispute messages | Service-level ownership check |

## AI Security

- **Dangerous actions blocked**: AI chat system prompt forbids bid placement, reserve price changes, or financial actions.
- **Prompt injection**: Pattern-based guard blocks system override attempts (ignore previous, set new instruction, etc); input truncated to 2000 chars.
- **OpenAI timeout**: 30s default via AbortController; configurable via `OPENAI_TIMEOUT_MS`.
- **Logging**: User queries redacted on injection attempt. All agent actions logged. PAN/Aadhaar/OTP/token/password fields redacted.
- **Human approval gate**: Admin-agent actions require explicit approve/reject via admin dashboard.

## Remaining Recommendations (Production)

1. **Use `@nestjs/throttler` instead of in-memory middleware** for distributed rate limiting.
2. **Replace placeholder S3 signed URLs** with real AWS SDK `getSignedUrlPromise`.
3. **Add WebAuthn native channel code** for true biometric authentication.
4. **Enable offline upload queue** production flag for investigator GPS/camera data.
5. **Install helmet** for production-ready security headers instead of manual `res.setHeader`.
6. **Add CSP nonce generation** for dynamic script loading if any.
7. **Run DB migration** — 29 Prisma models exist; confirm `ai_agent_logs`, `fraud_scores`, `fraud_events`, `audit_logs` tables are created.
8. **Complete e2e tests** — blocked without Docker/PostgreSQL.
