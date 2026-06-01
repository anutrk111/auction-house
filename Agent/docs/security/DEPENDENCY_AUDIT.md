# Dependency Security Audit Report

This report documents the security vulnerabilities that were identified by running `pnpm audit` but could not be resolved automatically via `pnpm audit --fix`.

## Summary of Findings

A total of 51 unresolved vulnerabilities remain in dependency packages across the monorepo workspace, consisting of 1 critical, 21 high, 22 moderate, and 7 low severity findings.

## Critical Severity Vulnerabilities

The following critical-severity security vulnerability was identified:

### 1. Authorization Bypass in Next.js Middleware
- **Package**: `next`
- **Vulnerability ID**: GHSA-f82v-jwr5-mffw
- **Severity**: Critical
- **Vulnerable Versions**: `>=14.0.0 <14.2.25`
- **Patched Version**: `>=14.2.25`
- **Affected Paths**:
  - `apps/buyer-web`
  - `apps/seller-dashboard`
  - `apps/admin-dashboard`
- **Recommended Action**: Upgrade Next.js to version `14.2.25` or higher (upgrading to `>=15.5.16` is recommended to address all Next.js findings).

## High Severity Vulnerabilities

The following high-severity security vulnerabilities were identified:

### 1. Glob CLI Command Injection
- **Package**: `glob`
- **Vulnerability ID**: GHSA-5j98-mcp5-4vw2
- **Severity**: High
- **Vulnerable Versions**: `>=10.2.0 <10.5.0`
- **Patched Version**: `>=10.5.0`
- **Affected Paths**:
  - `apps/backend` (via `@nestjs/cli`)
  - `apps/buyer-web`, `apps/seller-dashboard`, `apps/admin-dashboard` (via `eslint-config-next` / `@next/eslint-plugin-next`)
- **Recommended Action**: Update NestJS CLI devDependencies and Next.js eslint configs to versions referencing `glob` `>=10.5.0`.

### 2. Next.js Server Components Denial of Service (DoS)
- **Package**: `next`
- **Vulnerability IDs**: GHSA-h25m-26qc-wcjf, GHSA-q4gf-8mx6-v5v3, GHSA-8h8q-6873-q5fj
- **Severity**: High
- **Vulnerable Versions**: `<15.5.16`
- **Patched Version**: `>=15.5.16`
- **Affected Paths**:
  - `apps/buyer-web`
  - `apps/seller-dashboard`
  - `apps/admin-dashboard`
- **Recommended Action**: Carefully upgrade Next.js to version `15.5.16`. This requires checking compatibility of React 19 dependencies.

### 3. Next.js Server-Side Request Forgery (SSRF) and Middleware Bypass
- **Package**: `next`
- **Vulnerability IDs**: GHSA-c4j6-fc7j-m34r, GHSA-36qx-fr4f-26g5
- **Severity**: High
- **Vulnerable Versions**: `<15.5.16`
- **Patched Version**: `>=15.5.16`
- **Recommended Action**: Same as above (upgrade Next.js).

### 4. Tar (node-tar) Arbitrary File Write & Path Traversal
- **Package**: `tar`
- **Vulnerability IDs**: GHSA-34x7-hfp2-rc4v, GHSA-8qq5-rm4j-mr97, GHSA-83g3-92jg-28cx, GHSA-qffp-2rhf-9h96, GHSA-9ppj-qmqm-q256, GHSA-r6q2-hw4h-h46w
- **Severity**: High
- **Vulnerable Versions**: `<7.5.11`
- **Patched Version**: `>=7.5.11`
- **Affected Paths**:
  - `apps/backend` (via `argon2` -> `@mapbox/node-pre-gyp` -> `tar`)
- **Recommended Action**: Inject a package override in the root `package.json` for `tar` to enforce version `>=7.5.11` (or `6.2.2+` if using v6).

### 5. Multer Denial of Service (DoS)
- **Package**: `multer`
- **Vulnerability IDs**: GHSA-xf7r-hgr6-v32p, GHSA-v52c-386h-88mc, GHSA-5528-5vmv-3xc2
- **Severity**: High
- **Vulnerable Versions**: `<2.1.1`
- **Patched Version**: `>=2.1.1`
- **Affected Paths**:
  - `apps/backend` (via `@nestjs/platform-express` -> `multer`)
- **Recommended Action**: Update `@nestjs/platform-express` or configure package overrides for `multer` to `>=2.1.1`.

### 6. Lodash Code Injection and Prototype Pollution
- **Package**: `lodash`
- **Vulnerability ID**: GHSA-r5fr-rjxr-66jc
- **Severity**: High
- **Vulnerable Versions**: `<=4.17.23`
- **Patched Version**: `>=4.17.24`
- **Affected Paths**:
  - `apps/backend` (via `@nestjs/swagger`)
- **Recommended Action**: Upgrade `lodash` in NestJS swagger settings or use a resolution/override rule.

### 7. Picomatch ReDoS Quantifiers
- **Package**: `picomatch`
- **Vulnerability ID**: GHSA-c2c7-rcm5-vvqj
- **Severity**: High
- **Vulnerable Versions**: `<4.0.4`
- **Patched Version**: `>=4.0.4`
- **Affected Paths**:
  - Dev dependencies under `@angular-devkit/core`
- **Recommended Action**: Update dev tooling. Since this is only used at dev-time, production impact is low.
