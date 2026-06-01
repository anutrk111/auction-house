# Demo Script — Auction House Platform

## Before you start
- Run: `docker compose up -d`
- Run: `cd apps/backend && pnpm prisma:seed`
- Open 3 browser windows: localhost:3000, localhost:3001, localhost:3002
- Keep localhost:3000/demo open for quick credential access

## Flow 1 — Buyer experience (localhost:3000)
1. **Homepage** — Show "India's first transparent property auction platform"
2. **Browse Properties** — 4 properties load with prices in ₹
3. **Browse Auctions** — 3 auctions in different states (active/scheduled/ended)
4. **Sign in** as `buyer1@demo.com` / `Demo@123456`
5. **View the active "Sea View Apartment" auction** — Show live bid at ₹2.65Cr
6. **Show bid history** — 3 bids from 2 buyers competing

## Flow 2 — Seller experience (localhost:3001)
1. **Sign in** as `seller1@demo.com` / `Demo@123456`
2. **Dashboard** — Properties listed, auctions visible
3. **Show the "Add New Property" form** — All fields
4. **Show the active auction status**

## Flow 3 — Admin experience (localhost:3002)
1. **Sign in** as `admin@demo.com` / `Demo@123456`
2. **Dashboard** — Stat cards (users, properties, auctions)
3. **Users page** — List of all registered users
4. **KYC page** — Pending verification queue
5. **Auctions page** — All auctions with status filters
6. **Audit logs** — Full trail of every action

## Flow 4 — API / Technical (localhost:4000/docs)
1. **Open Swagger UI** — Show all documented endpoints
2. **Show /v1/transparency/stats** — Platform-wide numbers
3. **Show /metrics** — Prometheus metrics (raw)
4. **Mention**: Grafana at localhost:3003, Jaeger at localhost:16686

## Key talking points
- Real-time bidding via WebSocket (Socket.io)
- Razorpay payment integration (test mode)
- KYC verification with Aadhaar/PAN encryption
- RERA compliance, TDS/GST automation
- Fraud detection and shill-bidding prevention
- Full audit trail on every action
- 56 automated tests, k6 load-tested
