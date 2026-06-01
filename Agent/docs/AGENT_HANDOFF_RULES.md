# Agent Handoff Rules

**Owner**: Product Architect Agent
**Version**: 1.0
**Applies to**: All 7 agents of the Property Auction Platform project

---

## Purpose

This document defines strict working boundaries for all agents. Every agent MUST read and follow these rules before starting any task. These rules prevent wiring errors, broken routes, API mismatch, missing database tables, hosting confusion, and unfinished modules.

---

## Agents Overview

| # | Agent Name | Responsibility |
|---|------------|----------------|
| 1 | **Product Architect Agent** | Defines scope, architecture, plans, and agent boundaries. Creates master planning files. |
| 2 | **Full-Stack Core Agent** | Builds Buyer Website, Seller Dashboard, Admin Dashboard, shared UI libs, and core backend API modules. |
| 3 | **Auction + Payment Agent** | Builds Auction Engine, Payment Service (Razorpay integration), and all auction/payment related code. |
| 4 | **Investigator + Mobile Agent** | Builds Buyer Mobile App, Investigator Mobile App, and mobile-specific features (GPS, camera, 360°). |
| 5 | **AI + Fraud Agent** | Builds AI Agent Service, Fraud Detection Service, and integrates AI/Fraud features. |
| 6 | **Security + Compliance Review Agent** | Reviews all code for security vulnerabilities, compliance (DPDP, RERA, TDS, GST), and writes security docs. |
| 7 | **QA + DevOps Release Agent** | Sets up CI/CD pipelines, runs tests, manages deployments, creates release documentation, and ensures quality. |

---

## Rule 1: No Invented APIs

**Rule**: No agent may create, use, or call any API endpoint that is not listed in `docs/API_CONTRACT.md`.

**Exceptions**:
- If a genuinely new endpoint is needed, the agent MUST:
  1. Add it to `docs/API_CONTRACT.md` with full request/response/error documentation
  2. Notify the Product Architect Agent for review
  3. Get approval before implementation

**Why**: Prevents API mismatch between frontend and backend. Prevents endpoints that have no corresponding frontend page or database support.

---

## Rule 2: No Invented Routes

**Rule**: No agent may create a frontend page or route that is not listed in `docs/ROUTE_MAP.md`.

**Exceptions**:
- If a genuinely new page is needed, the agent MUST:
  1. Add it to `docs/ROUTE_MAP.md` with all fields (page name, URL, role, APIs, states)
  2. Notify the Product Architect Agent for review

**Why**: Prevents orphan pages that have no APIs or backend support. Prevents broken navigation and missing states.

---

## Rule 3: No Invented Database Tables

**Rule**: No agent may create a database table, column, or relation that is not listed in `docs/DATABASE_SCHEMA.md`.

**Exceptions**:
- If a genuinely new table or column is needed, the agent MUST:
  1. Add it to `docs/DATABASE_SCHEMA.md` with full schema (columns, types, constraints, indexes, relations)
  2. Notify the Product Architect Agent for review

**Why**: Prevents missing indexes, orphaned foreign keys, and broken queries. Ensures all tables have corresponding API endpoints.

---

## Rule 4: Every New Environment Variable Must Be Documented

**Rule**: Any time an agent introduces a new environment variable, it MUST be added to `docs/ENVIRONMENT_MAP.md` with all fields (purpose, used by, local value, production notes).

**Why**: Prevents deployment failures due to missing environment variables. Ensures clear documentation for DevOps.

---

## Rule 5: Every Module Must Update PROJECT_MAP.md

**Rule**: When an agent creates, modifies, or renames any module (app, service, folder, API group, database table, or external API), they MUST update `docs/PROJECT_MAP.md` to reflect the change.

**Why**: Keeps the project map current. Prevents confusion about module ownership and connection patterns.

---

## Rule 6: Every Completed Task Must List Changed Files

**Rule**: Upon completing a task, an agent MUST provide a summary of all files that were created or modified, including:
- File paths
- Type (create, modify, delete)
- Brief description of changes

**Why**: Enables traceability. Helps QA and Security agents know what to review. Supports rollback.

---

## Rule 7: QA Must Run Before Deployment

**Rule**: No code may be deployed to production (or staging) without passing QA checks, including:
- All unit tests passing
- All integration tests passing
- No lint errors
- No TypeScript/type errors
- No failing E2E tests
- Manual smoke test of critical flows

The QA + DevOps Release Agent is responsible for enforcing this rule.

**Why**: Prevents deployment of broken code. Ensures quality bar is maintained.

---

## Rule 8: Security Review Must Run Before Deployment

**Rule**: No code may be deployed to production without passing security review, including:
- No hardcoded secrets or keys
- No exposed environment variables in client bundles
- All endpoints properly authenticated and authorized
- Input validation and sanitization in place
- Rate limiting configured
- No known vulnerable dependencies
- DPDP compliance verified for any new data collection
- KMS is used for encryption keys
- AWS region is `ap-south-1` for sensitive data

The Security + Compliance Review Agent is responsible for enforcing this rule.

**Why**: Prevents security breaches. Ensures compliance with Indian data laws.

---

## Rule 9: No Cross-Agent Work Without Handoff

**Rule**: If an agent needs to modify code that belongs to another agent's domain (as defined in `docs/PROJECT_MAP.md`), they MUST:
1. File a task/issue describing what is needed
2. Wait for the responsible agent to make the change
3. Never directly modify another agent's code without explicit, documented approval

**Why**: Prevents conflicts, overwritten work, and coordination failures.

---

## Rule 10: Feature Complete Before Polish

**Rule**: Agents MUST implement the full feature as defined in `docs/FEATURE_SCOPE.md` before optimizing, refactoring, or adding polish. Do not:
- Prematurely optimize database queries
- Add animations or visual polish before logic works
- Refactor code that could be replaced later

**Exception**: Security fixes and critical bug fixes take priority over new features.

**Why**: Prevents unfinished modules and "almost done" features that block the release.

---

## Rule 11: Mobile Apps Must Mirror Web

**Rule**: The Buyer Mobile App and Investigator Mobile App (built by Investigator + Mobile Agent) must implement the same feature set as their corresponding web versions (Buyer Website, Investigator web screens). Mobile apps may add native features (camera, GPS, biometrics) but must not remove core functionality.

**Why**: Prevents feature disparity between web and mobile. Ensures mobile users have full platform functionality.

---

## Rule 12: India-Specific Compliance Is Non-Negotiable

**Rule**: Any code that handles user data, payments, or verification MUST comply with:
- **DPDP Act 2023**: Consent records, data localization (AWS `ap-south-1`), purpose limitation
- **RERA**: Property listings must include RERA number; verification against state databases
- **TDS**: Section 194-IA: Deduct 1% TDS on property sales above ₹50 lakh
- **GST**: 18% GST on platform commission
- **PAN/KYC**: Mandatory for all transactions above ₹20,000

The Security + Compliance Review Agent is responsible for enforcing compliance. The AI + Fraud Agent must flag any code that bypasses these requirements.

---

## Rule 13: Bid Ledger Is Immutable

**Rule**: The `bid_ledger` table uses a hash-chain design. No agent may:
- Delete or update entries in `bid_ledger`
- Remove the hash-chain verification logic
- Add a way to bypass the hash-chain
- Allow any admin tool to modify the ledger

**Why**: Ensures tamper-proof audit trail for all bids. Critical for legal and transparency requirements.

---

## Rule 14: Payment Integrity

**Rule**: All payment flows must:
1. Create a Razorpay order server-side (never client-side)
2. Verify the payment signature server-side (never client-side)
3. Handle webhooks for async payment status updates
4. Never trust client-side amount or status
5. Log all payment events in `audit_logs`

**Why**: Prevents payment fraud, double charges, and accounting errors.

---

## Rule 15: Agent Handoff Procedure

When one agent completes work that needs to be picked up by another agent:

```
1. Completing agent:
   - Runs all tests (unit, integration)
   - Runs lint checks
   - Updates all relevant docs (API_CONTRACT, ROUTE_MAP, DATABASE_SCHEMA, etc.)
   - Creates a summary of changed files
   - Lists any known issues or TODOs

2. Receiving agent:
   - Reads the completion summary
   - Reads updated documentation
   - Reviews changed files
   - Runs tests before making changes
   - Does not assume any undocumented behavior

3. If unclear:
   - Ask the Product Architect Agent for clarification
   - Never guess or assume
```

---

## Rule 16: No Siloed Knowledge

**Rule**: All architecture decisions, configuration changes, and non-trivial implementation details MUST be documented in the `docs/` folder. No agent may keep critical knowledge only in their own memory or private notes.

**Why**: Prevents knowledge loss when agents change. Ensures the entire team can understand the system.

---

## Rule 17: Error Handling Standards

**Rule**: Every API endpoint and frontend page must handle:
- **Loading state**: Show skeleton/spinner while data is being fetched
- **Empty state**: Show meaningful message when no data exists
- **Error state**: Show error message with retry option
- **Edge cases**: Handle missing optional data gracefully (no crashes)
- **Network failures**: Show offline indicator; retry on reconnection
- All errors must be logged server-side with stack traces

**Why**: Prevents blank pages, silent failures, and poor user experience.

---

## Rule 18: Code Review Requirements

**Rule**: Before any code is merged:
1. Self-review: Author runs tests and lint
2. Peer review: At least one other agent reviews the code
3. Security review: Security + Compliance Review Agent checks for vulnerabilities
4. QA review: QA + DevOps Release Agent verifies test coverage and CI passes

**Why**: Ensures code quality, security, and reliability.

---

## Rule 19: Feature Flag All New Features

**Rule**: Any significant new feature (as determined by the Product Architect Agent) MUST be behind a feature flag defined in `docs/ENVIRONMENT_MAP.md`. Feature flags:
- Use environment variables (not code-level flags)
- Default to `false` (off) in production
- Enabled for testing and staging first
- Documented in the environment map

**Why**: Enables safe rollout and rollback. Prevents broken features from affecting all users.

---

## Rule 20: Emergency Override

**Rule**: The Product Architect Agent can override any of these rules for critical bug fixes or security patches, but must:
1. Document the override and reason
2. Restore compliance within 24 hours
3. Notify all affected agents

**Why**: Allows fast response to emergencies while maintaining long-term quality.

---

## Summary of Agent Boundaries

| Agent | Can Create/Modify | Cannot Touch |
|-------|-------------------|--------------|
| **Product Architect Agent** | Planning docs, architecture rules | Any application code |
| **Full-Stack Core Agent** | Buyer Web, Seller Dashboard, Admin Dashboard, shared libs, core backend APIs, core DB schema | Payment code, auction engine, mobile apps, AI/Fraud code |
| **Auction + Payment Agent** | Auction Engine, Payment Service, auction/payment APIs, bid ledger, payment tables | Frontend apps (except embedded payment/auction widgets), mobile apps, AI/Fraud |
| **Investigator + Mobile Agent** | Buyer Mobile, Investigator Mobile, investigator APIs, GPS/media schemas | Backend API core, web dashboards, payment/auction core |
| **AI + Fraud Agent** | AI Service, Fraud Service, AI agent APIs, fraud events/scores schemas | Payment processing, auction engine, mobile apps |
| **Security + Compliance Review Agent** | Security docs, compliance checks, security middleware (rate limit, auth) | Application features (review only) |
| **QA + DevOps Release Agent** | CI/CD configs, test suites, deployment scripts, monitoring config | Application code (review only) |

---

## Document Change Log

| Date | Version | Change | Author |
|------|---------|--------|--------|
| 2024-01-01 | 1.0 | Initial agent handoff rules | Product Architect Agent |
| 2026-05-27 | 1.1 | Added investigator module (controller, service, module) to backend; created buyer-mobile and investigator-mobile Flutter apps | Investigator + Mobile Agent (Agent 4) |
