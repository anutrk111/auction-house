# Smoke Test Checklist

## Authentication
- [ ] POST /v1/auth/register — returns 201 with user data
- [ ] POST /v1/auth/login — returns 200 with JWT tokens
- [ ] GET /v1/auth/profile — returns 200 with authenticated user
- [ ] POST /v1/auth/logout — returns 200

## Properties
- [ ] GET /v1/properties — returns 200 with paginated list
- [ ] GET /v1/properties/:id — returns 200 with full detail
- [ ] GET /v1/properties/:id/media — returns 200 with media list
- [ ] GET /v1/properties/search — returns 200 with filtered results

## Auctions
- [ ] GET /v1/auctions — returns 200 with auction list
- [ ] GET /v1/auctions/:id — returns 200 with auction detail
- [ ] GET /v1/auctions/:id/bids — returns 200 with bid history

## KYC
- [ ] POST /v1/kyc/submit — returns 200 with consent check
- [ ] GET /v1/kyc/status — returns 200 with KYC status

## Payments (Test Mode)
- [ ] POST /v1/payments/create-order — returns 200 with Razorpay order
- [ ] POST /v1/payments/verify — returns 200 with signature verification
- [ ] GET /v1/payments/history — returns 200 with payment list

## Admin Dashboard
- [ ] Admin login works
- [ ] User management page loads
- [ ] Fraud alerts page loads
- [ ] KYC queue page loads

## AI/Fraud (if enabled)
- [ ] GET /v1/fraud/scores/:userId — returns 200
- [ ] POST /v1/fraud/approval-requests — returns 201
- [ ] POST /v1/ai/chat — returns 200 with AI response

## Transparency
- [ ] GET /v1/transparency/stats — returns 200
- [ ] GET /v1/transparency/recent-results — returns 200

## Health
- [ ] GET /v1/health — returns 200
- [ ] GET /v1/health/db — returns 200
- [ ] GET /v1/health/ready — returns 200

## Mobile (Flutter — basic)
- [ ] Buyer mobile: splash -> login -> property list loads
- [ ] Investigator mobile: login -> assignment list loads
