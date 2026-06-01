# Changelog

## [Unreleased]

### Added
- Initial platform scaffolding and monorepo setup
- Buyer website (Next.js), seller dashboard, admin dashboard
- NestJS backend with PostgreSQL (Prisma) and Redis
- Flutter buyer mobile app and investigator mobile app
- Live auction engine with WebSocket (Socket.IO)
- Razorpay payment integration
- KYC/RERA verification workflows
- AI agents (buyer, seller, admin) with OpenAI integration
- Fraud detection with risk scoring, shill bidding detection
- Investigator GPS/geofence verification with media capture
- Security documentation and compliance review
- CI/CD workflows (GitHub Actions)
- Dockerfiles and Docker Compose for local development
- Comprehensive release and deployment documentation

### Security
- DPDP Act 2023 compliance (consent, data minimisation, localization)
- AES-256-GCM encryption for sensitive PII
- Rate limiting, RBAC, and security middleware
- Sensitive data redaction in audit logs
- Fraud scoring and human approval gates
