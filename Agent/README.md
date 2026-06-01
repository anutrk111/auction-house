# Auction Platform

India-first property auction platform connecting buyers, sellers, investigators, and administrators with robust verification, AI assistance, and fraud prevention.

## Architecture

```
apps/
├── backend/              # NestJS API (port 4000)
├── buyer-web/            # Next.js buyer website (port 3000)
├── seller-dashboard/     # Next.js seller dashboard (port 3001)
├── admin-dashboard/      # Next.js admin dashboard (port 3002)
├── buyer-mobile/         # Flutter buyer mobile app
└── investigator-mobile/  # Flutter investigator mobile app
libs/
├── types/                # Shared TypeScript types
├── utils/                # Shared utilities
└── ui/                   # Shared UI components
```

## Prerequisites

- Node.js 18+
- pnpm 9+
- PostgreSQL 16
- Redis 7
- Docker & Docker Compose (recommended)
- Flutter SDK 3.x (for mobile)

## Quick Start

```bash
# Clone & install
git clone <repo>
pnpm install

# Start infrastructure
docker compose up -d postgres redis

# Backend setup
pnpm --filter backend prisma:migrate:dev
pnpm --filter backend prisma:seed

# Start development
pnpm dev
```

## Documentation

See [docs/](./docs/) for architecture, API contracts, deployment, and security documentation.

## License

Proprietary — All rights reserved.
