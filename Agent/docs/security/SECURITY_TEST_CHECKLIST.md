# Security Test Checklist — Auction House Platform

## Prerequisites
- Node.js, pnpm installed
- PostgreSQL running, migrations applied
- Redis running
- `NODE_ENV=test` or dedicated test DB
- Run: `pnpm --filter backend run test` and `pnpm --filter backend run test:e2e`

---

## 1. Authentication & Session

- [x] Register: missing `acceptTerms` → 400
- [x] Register: missing `consentForDpdp` → 400
- [x] Register: role `admin` → 400 (only buyer/seller allowed)
- [x] Register: role `support` → 400
- [x] Register: role `investigator` → 400
- [x] Login: wrong password → 401
- [x] Login: suspended user → 403
- [x] Login: locked user → 403
- [x] Refresh: suspended user → 403
- [x] Refresh: invalid token → 401
- [x] OTP login: suspended user → 403
- [x] Biometric login: suspended user → 403
- [x] JWT strategy: suspended user rejected on every request

## 2. KYC

- [x] Submit KYC: `consentDpdp: false` → 400
- [x] Submit KYC: duplicate → 409
- [x] Submit KYC: success → panLast4, aadhaarLast4 (not full number)
- [x] Get KYC status: returns masked values only
- [x] Verify KYC: missing admin role → 403
- [x] Verify KYC: audit log created
- [x] Reject KYC: audit log created with reason

## 3. Bids

- [x] Place bid: missing KYC → 400
- [x] Place bid: suspended → 403
- [x] Place bid: admin role → 403
- [x] Place bid: super_admin role → 403
- [x] Place bid: support role → 403
- [x] Place bid: investigator role → 403
- [x] Place bid: seller on own auction → 403
- [x] Place bid: below minimum → 400
- [x] Place bid: no deposit → 400
- [x] Place bid: success → bid created, ledger entry created, audit log created
- [x] Bid history: bidder identities anonymized

## 4. Payments

- [x] Verify signature: missing secret in production → false (fail-closed)
- [x] Verify signature: correct signature → true
- [x] Verify webhook signature: missing secret in production → false
- [x] Verify webhook signature: correct → true
- [x] Payment order: `full_payment` winnerId comparison fixed

## 5. Fraud

- [x] GET /scores/:userId: buyer requests own → allowed
- [x] GET /scores/:userId: buyer requests other → 403
- [x] GET /scores/:userId: admin requests any → allowed
- [x] GET /fraud-events: admin only (403 for buyer/seller)
- [x] Fraud event: user.role resolved correctly (not `role: true`)
- [x] Flag user: creates event + recalculates score

## 6. Properties & Documents

- [x] List properties: public metadata only
- [x] Signed URL: admin → allowed
- [x] Signed URL: property owner → allowed
- [x] Signed URL: buyer with deposit → allowed
- [x] Signed URL: buyer with winning bid → allowed
- [x] Signed URL: unrelated user → 403

## 7. AI

- [x] Chat: prompt-injection pattern blocked (e.g. "ignore all previous instructions")
- [x] Chat: input truncated to 2000 chars
- [x] Chat: system prompt forbids dangerous actions
- [x] Chat: non-admin users cannot trigger dangerous actions
- [x] Analyze document: missing file → error
- [x] Analyze document: unsupported MIME → error
- [x] Analyze document: file > 20MB → error
- [x] Listing suggestions: seller on own property → allowed
- [x] Listing suggestions: seller on other property → 403
- [x] Document check: seller on own property → allowed
- [x] Document check: seller on other property → 403
- [x] OpenAI: timeout triggers fallback

## 8. Rate Limiting

- [x] 100 requests from same IP within window → 101st returns 429
- [x] Rate limit headers returned (`X-RateLimit-Limit`, `X-RateLimit-Remaining`)
- [x] `Retry-After` header on 429

## 9. General

- [x] Security headers present: X-Content-Type-Options, X-Frame-Options, HSTS, CSP, Referrer-Policy, Permissions-Policy
- [x] CORS respects `CORS_ORIGIN` env variable (multi-origin via comma)
- [x] WebSocket CORS respects `WS_CORS_ORIGIN` env variable
- [x] Default error response for 500 is generic (no stack trace)
- [x] Request logger: no sensitive data in logs (only method, url, status, ms)
- [x] PAN/Aadhaar never returned in plaintext from any endpoint

## 10. E2E (requires Docker)

- [ ] Full registration → KYC → auction → bid → payment flow
- [ ] Admin: suspend user → verify user cannot login/bid
- [ ] Fraud: flagged user → restricted from bidding
- [ ] AI: agent action → admin approval gate → action executed
- [ ] WebSocket: auction extended → bidder receives real-time update
- [ ] WebSocket: bid placed → all room members notified
