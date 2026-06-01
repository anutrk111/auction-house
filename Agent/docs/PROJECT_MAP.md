# Project Map

## App List
1. Buyer Website (Next.js) - `apps/buyer-web`
2. Buyer Mobile App (Flutter) - `apps/buyer-mobile`
3. Seller Dashboard (Web) - `apps/seller-dashboard`
4. Admin Dashboard (Web) - `apps/admin-dashboard`
5. Investigator App (Mobile - Flutter) - `apps/investigator-mobile`
6. Backend API (NestJS) - `apps/backend`
7. Live Auction Engine (Go/NestJS with Redis) - `apps/auction-engine`
8. Payment Service (Razorpay integration) - `apps/payment-service` (could be part of backend)
9. AI Agent Service (OpenAI integration) - `apps/ai-service`
10. Fraud Detection Service - `apps/fraud-service`
11. Notification Service (WhatsApp, SMS, Email, Push) - `apps/notification-service`
12. Transparency & Certificate Service - `apps/transparency-service`
13. Dispute Management Service - `apps/dispute-service`
14. Analytics Service - `apps/analytics-service`

Note: Some services may be combined for simplicity in Version 1 (e.g., payment, AI, fraud, notification, transparency, dispute, analytics could be part of the backend). However, we define them as separate services for scalability.

## Backend Service List
- Authentication Service
- User Management Service
- Property Service
- Auction Service
- Bid Service
- Payment Service
- KYC/Verification Service
- Investigator Service (built by Agent 4)
- Admin Service
- AI Agent Service
- Fraud Detection Service
- Notification Service
- Dispute Service
- Transparency Service
- Analytics Service
- Auction Engine (real-time bidding)

## Folder Structure
```
auction-platform/
│
├── apps/
│   ├── buyer-web/                 # Next.js buyer website
│   ├── buyer-mobile/              # Flutter buyer app
│   ├── seller-dashboard/          # Next.js seller dashboard
│   ├── admin-dashboard/           # Next.js admin dashboard
│   ├── investigator-mobile/       # Flutter investigator app
│   ├── buyer-mobile/              # Flutter buyer mobile app (built by Agent 4)
│   ├── investigator-mobile/       # Flutter investigator mobile app (built by Agent 4)
│   ├── backend/                   # NestJS backend API
│   ├── auction-engine/            # Go or NestJS auction engine
│   ├── payment-service/           # Payment processing (Razorpay)
│   ├── ai-service/                # AI agents service
│   ├── fraud-service/             # Fraud detection service
│   ├── notification-service/      # Notification service
│   ├── transparency-service/      # Transparency and certificates
│   ├── dispute-service/           # Dispute management
│   └── analytics-service/         # Analytics and reporting
│
├── libs/
│   ├── ui/                        # Shared UI components (React/Flutter)
│   ├── types/                     # Shared TypeScript types
│   ├── utils/                     # Shared utilities
│   ├── config/                    # Shared configuration
│   └── database/                  # Database schemas and migrations (Prisma/TypeORM)
│
├── docs/                          # Documentation (this folder)
│
├── scripts/                       # Deployment and utility scripts
│
├── .github/                       # GitHub workflows
│
├── docker-compose.yml             # Local development setup
├── Dockerfile                     # Base Dockerfile (if needed)
├── package.json                   # Root package.json (for monorepo scripts)
├── pnpm-workspace.yaml            # If using pnpm
└── README.md
```

## Module Ownership
- **Product Architect Agent**: Defines scope, maps, contracts, and rules.
- **Full-Stack Core Agent**: Builds buyer website, seller dashboard, admin dashboard, and shared UI/libs.
- **Auction + Payment Agent**: Builds auction engine, payment service, and integrates with backend for auctions and payments.
- **Investigator + Mobile Agent**: Builds buyer mobile app, investigator mobile app, and mobile-specific features.
- **AI + Fraud Agent**: Builds AI agent service, fraud detection service, and integrates them. (COMPLETED — Agent 5: AI module at `apps/backend/src/ai/`, Fraud module at `apps/backend/src/fraud/`)
- **Security + Compliance Review Agent**: Reviews all code for security, compliance, and writes security-related docs.
- **QA + DevOps Release Agent**: Sets up CI/CD, runs tests, manages deployments, and creates release documentation.

## Pages
### Buyer Website
- Home/Landing Page
- Property Listing Page (search/filter)
- Property Detail Page
- Auction Detail Page (live bidding)
- Bid History
- Watchlist
- Profile & KYC
- Payment Methods
- Auction Certificates
- Transparency Portal
- Dispute Center
- Help/Support

### Buyer Mobile App
- Mirrors website with mobile-optimized views
- Push notification settings
- Biometric login

### Seller Dashboard
- Dashboard Overview
- List New Property
- Manage Listings
- Auction Schedule & History
- Bid Tracking
- Payouts & Payments
- Document Management
- Profile & KYC

### Admin Dashboard
- Dashboard Overview
- User Management
- Property & Auction Oversight
- KYC & Verification Queue
- Fraud Alerts
- Dispute Management
- Analytics & Reports
- System Settings
- Audit Logs

### Investigator Mobile App
- Assignment List
- Assignment Details
- Visit Logging (GPS, media capture)
- Report Submission
- Expense Tracking
- Profile & Earnings

## API Groups
- Auth
- Users
- KYC
- Properties
- Property Media
- Auctions
- Bids
- Payments
- RERA
- Investigator
- Admin
- AI Agents
- Fraud
- Notifications
- Disputes
- Analytics
- Public Transparency

## Database Tables (Overview)
- users, roles, user_sessions
- buyers, sellers, investigators, admins
- properties, property_documents, property_media, property_verifications
- rera_records
- auctions, bids, bid_ledger, auction_certificates
- payments, deposits, refunds
- kyc_records, consent_records
- notifications, watchlists
- fraud_scores, fraud_events, ai_agent_logs
- investigator_visits, gps_locked_media
- disputes
- analytics_events, audit_logs

## External APIs
- Razorpay API (payments)
- OpenAI API (AI agents)
- Google Maps API (maps, geocoding)
- Ola Maps API (alternative maps)
- NSDL API (PAN verification)
- Aadhaar API or DigiLocker (Aadhaar verification)
- State RERA APIs (RERA verification)
- WhatsApp Business API (notifications)
- SMTP providers (email)
- SMS gateways (SMS fallback)
- Push notification services (FCM, APNS)
- AWS S3 (storage)
- AWS KMS (key management)
- OpenSearch/Elasticsearch (search)
- Redis (caching, locking)

## Ports
- Buyer Website: 3000 (dev), 80/443 (prod via NGINX)
- Seller Dashboard: 3001 (dev), 80/443 (prod)
- Admin Dashboard: 3002 (dev), 80/443 (prod)
- Buyer Mobile: connects to backend API
- Investigator Mobile: connects to backend API
- Backend API: 4000 (dev), 80/443 (prod)
- Auction Engine: 4001 (dev), internal or 80/443 (prod)
- Payment Service: 4002 (dev), internal or 80/443 (prod)
- AI Service: 4003 (dev), internal or 80/443 (prod)
- Fraud Service: 4004 (dev), internal or 80/443 (prod)
- Notification Service: 4005 (dev), internal or 80/443 (prod)
- Transparency Service: 4006 (dev), internal or 80/443 (prod)
- Dispute Service: 4007 (dev), internal or 80/443 (prod)
- Analytics Service: 4008 (dev), internal or 80/443 (prod)

## Dependencies
### Shared
- TypeScript
- Prisma/TypeORM
- Redis
- PostgreSQL
- Docker
- Kubernetes (for prod)

### Frontend (Next.js)
- React
- Next.js
- Tailwind CSS
- SWR or React Query
- WebSocket client

### Frontend (Flutter)
- Flutter SDK
- Dart
- Provider/Bloc for state management
- Firebase Cloud Messaging (push notifications)
- Image picker
- Video player (for 360° media)
- Google Maps Flutter plugin

### Backend (NestJS)
- NestJS Framework
- TypeORM or Prisma
- Passport (JWT)
- WebSocket gateway
- Redis client
- Razorpay Node SDK
- OpenAI Node SDK
- AWS SDK
- Node-cache or similar

### Auction Engine (if Go)
- Go 1.18+
- Redis client
- Gin or Echo (for HTTP if needed)
- WebSocket library (e.g., gorilla/websocket)

## Connections Between Modules
1. **Frontend Apps** <-> **Backend API** via REST/WebSocket
2. **Backend API** <-> **Database** (PostgreSQL) via ORM
3. **Backend API** <-> **Redis** for caching and locking
4. **Auction Engine** <-> **Redis** for distributed locking and real-time bid processing
5. **Payment Service** <-> **Razorpay API** for payment processing
6. **AI Service** <-> **OpenAI API** for AI capabilities
7. **Fraud Service** <-> **Backend API** to receive events and send scores
8. **Notification Service** <-> **Backend API** to trigger notifications
9. **Notification Service** <-> **External APIs** (WhatsApp, SMS, Email, Push)
10. **Transparency Service** <-> **Backend API** to generate certificates and public logs
11. **Dispute Service** <-> **Backend API** to manage dispute lifecycle
12. **Analytics Service** <-> **Backend API** to ingest events and produce reports
13. **Investigator Mobile App** <-> **Backend API** to get assignments and submit reports
14. **Backend API** <-> **External Verification APIs** (PAN, Aadhaar, RERA)
15. **All Services** <-> **AWS S3** for storage of media and documents
16. **All Services** <-> **AWS KMS** for encryption key management