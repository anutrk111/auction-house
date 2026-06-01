# Release Plan

## Versioning Strategy

- **Semantic Versioning**: `MAJOR.MINOR.PATCH`
- **Pre-release**: `MAJOR.MINOR.PATCH-rc.N` for staging/testing
- **Tags**: git tags follow `vMAJOR.MINOR.PATCH`

## Release Branches

| Branch | Purpose | Deploy To |
|--------|---------|-----------|
| `develop` | Active development | Staging |
| `main` | Production-ready code | Production |
| `release/v*` | Release candidate testing | Staging |
| `hotfix/*` | Urgent production fixes | Production (direct) |

## Release Scope (v1.0.0)

- Buyer website, seller dashboard, admin dashboard
- Buyer & investigator mobile apps
- Backend API with all modules
- Live auction engine (WebSocket)
- Razorpay payment integration
- KYC/RERA verification
- AI buyer/seller/admin agents
- Fraud detection & shill bidding detection
- Investigator GPS verification
- DPDP/RERA/TDS/GST compliance

## Environment Promotion

```
develop ──build/test──> staging ──approval──> production
```

### Gates
1. **Build Gate**: All apps compile, unit tests pass
2. **Lint Gate**: ESLint passes, no warnings for critical rules
3. **Test Gate**: All unit + integration tests pass (76+ passing)
4. **Security Gate**: No secrets committed, dependency audit passes
5. **Approval Gate**: Product owner sign-off

## Release Cadence

- MVP: Single release v1.0.0
- Post-MVP: Monthly minor releases, bi-weekly patch releases
- Hotfixes: As needed, within 24 hours of discovery
