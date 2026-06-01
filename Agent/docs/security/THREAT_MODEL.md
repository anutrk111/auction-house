# Threat Model — Auction House Platform

## Assets

| Asset | Sensitivity | Location |
|-------|-------------|----------|
| User credentials (password hashes) | CRITICAL | Prisma `user.passwordHash` (argon2) |
| PAN / Aadhaar numbers | CRITICAL | Prisma `kycRecord.{panEncrypted,aadhaarEncrypted}` (AES-256-GCM) |
| JWT access & refresh tokens | HIGH | In-memory / `flutter_secure_storage` |
| Payment transaction data | HIGH | Prisma `payment`, `razorpayOrder` tables |
| Bid history & ledger | HIGH | Prisma `bid`, `bidLedger` tables |
| Property documents | HIGH | S3 (placeholder signed URLs) |
| Fraud scores & events | MEDIUM | Prisma `fraudScore`, `fraudEvent` tables |
| AI conversation logs | LOW | Prisma `aiAgentLog` table |
| OTPs & reset tokens | MEDIUM | Redis (hashed in DB) |
| WebSocket auction feed | LOW | In-memory Socket.IO |

## Trust Boundaries

```
[User Browser/App] ─── TLS ───▶ [NestJS API Gateway] ───▶ [PostgreSQL / Redis]
                                      │
                                      ├──▶ [OpenAI API] (AI module)
                                      └──▶ [Razorpay API] (payment gateway)
```

## Threat Actors

| Actor | Motivation | Capability |
|-------|------------|------------|
| Unauthenticated attacker | Data exfiltration, service abuse | Network-level; can hit any public endpoint |
| Authenticated buyer | View other bids/identities, access restricted data | Valid JWT; can call authenticated endpoints |
| Disgruntled seller | Fraud, bid manipulation | Seller credentials |
| Compromised admin | Full data access | Admin JWT |
| External AI attacker | Prompt injection, data extraction | Can send crafted queries to AI chat |
| Fraudulent bidder | Shill bidding, collusion | Multiple accounts |

## Threats & Mitigations

### T1: Unauthenticated access to protected data
- **Mitigation**: `JwtAuthGuard` on all sensitive endpoints; `RolesGuard` for admin-only endpoints.
- **Status**: VERIFIED — all controllers checked.

### T2: Token theft / replay
- **Mitigation**: JWT short expiry (15m access, 7d refresh); refresh rotation enforced.
- **Status**: VERIFIED in `auth.service.ts`.

### T3: Suspension bypass via non-login token issuance
- **Mitigation**: `assertUserCanAuthenticate()` in refresh, OTP, biometric flows.
- **Status**: FIXED in Agent 6.

### T4: Payment signature forgery
- **Mitigation**: `verifySignature` fail-closed in production.
- **Status**: FIXED in Agent 6.

### T5: Bid placement from restricted roles
- **Mitigation**: role check in `bids.service.ts.place()` blocks admin, super_admin, support, investigator.
- **Status**: FIXED in Agent 6.

### T6: Cross-user fraud score access
- **Mitigation**: Ownership check in `fraud.controller.ts GET /scores/:userId`.
- **Status**: FIXED in Agent 6.

### T7: KYC document access without ownership
- **Mitigation**: Signed URL endpoint validates admin, owner, or buyer-with-deposit.
- **Status**: FIXED in Agent 6.

### T8: AI prompt injection
- **Mitigation**: Pattern-based guard rejects system override attempts; input truncated to 2000 chars; system prompt forbids dangerous actions.
- **Status**: FIXED in Agent 6.

### T9: OpenAI API abuse / cost
- **Mitigation**: `OPENAI_API_KEY` env-only; fallback mode when unset; timeout via AbortController.
- **Status**: FIXED in Agent 6.

### T10: Rate-limit bypass
- **Mitigation**: Global in-memory rate limiter; configurable window/max.
- **Status**: FIXED in Agent 6.

### T11: Data exfiltration via API
- **Mitigation**: Global exception filter returns generic 500 message; stack logged server-side only.
- **Status**: VERIFIED in `global-exception.filter.ts`.

### T12: WebSocket message injection
- **Mitigation**: Auction room membership based on server-emitted events only; no client-to-client relay.
- **Status**: VERIFIED — `AuctionGateway` only emits, never receives client messages beyond connection.

## Data Flow Diagrams

### Authentication
```
Client ─POST /auth/login──▶ auth.service.login()
  │                          ├── validate password (argon2)
  │                          ├── check suspension/lock
  │                          └── return { accessToken, refreshToken }
  │
  └──▶ jwt.strategy.validate() ──▶ check suspension/lock on every request
```

### Bid Placement
```
Client ─POST /bids──▶ bids.service.place()
  │                    ├── acquire Redis lock
  │                    ├── validate user (suspended? KYC? role? buyer?)
  │                    ├── validate auction (active? not own?)
  │                    ├── validate amount (≥ min increment)
  │                    ├── check deposit
  │                    ├── $transaction: update outbid, create bid, update auction
  │                    ├── bidLedgerService.createLedgerEntry()
  │                    ├── auditLog.create()
  │                    ├── auto-extend (if enabled)
  │                    ├── emit via WebSocket
  │                    └── notify outbid user
  │
  └──▶ release Redis lock
```

## Attack Surface Summary

| Attack Vector | Exposure | Mitigation |
|---------------|----------|------------|
| Public API endpoints | 7 (register, login, refresh, forgot-password, reset-password, send-otp, verify-otp, contact) | Rate limiting, input validation |
| Authenticated API endpoints | 50+ | JWT guard, role guard |
| WebSocket | 1 namespace (`/ws/auctions`) | Room-scoped, origin validation |
| File upload | 1 endpoint (`POST /ai/analyze-document`) | MIME + size validation |
| AI chat | 1 endpoint | Prompt-injection guard, input truncation |
| External APIs | OpenAI, Razorpay | API key env-only, timeout, fail-closed |
