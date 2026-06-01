# Contributing

## Development Workflow

1. Pull latest changes from `main`
2. Create a feature branch from `main`
3. Make changes following code conventions
4. Run `pnpm lint` and `pnpm test` before committing
5. Create a pull request targeting `main`

## Code Standards

- TypeScript strict mode enabled
- ESLint + Prettier for code formatting
- NestJS conventions for backend
- Next.js App Router conventions for frontend
- Flutter conventions for mobile apps

## Testing

- Backend: Jest (`pnpm --filter backend test`)
- Frontend: Vitest/Jest (when configured)
- Mobile: Flutter test (when SDK available)
- E2E: Jest with supertest (`pnpm --filter backend test:e2e`)

## Commit Messages

Follow conventional commits: `type(scope): description`

Types: feat, fix, chore, docs, test, refactor, security

## Pull Request Process

1. Ensure all tests pass
2. Ensure lint passes
3. Update documentation if APIs change
4. Request review from at least one maintainer
