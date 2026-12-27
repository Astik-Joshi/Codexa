# Codexa Testing Guide

## Running Tests
- **API (44 tests):** `pnpm --filter @codexa/api test`
- **Collaboration (2 tests):** `pnpm --filter @codexa/collaboration test`
- **Execution (3 tests):** `pnpm --filter @codexa/execution test`

## Test Breakdown
- `packages/api/src/__tests__/auth.service.test.ts` (6 unit tests, mocked Prisma/Redis)
- `packages/api/src/__tests__/workspace.service.test.ts` (14 unit tests, mocked repository)
- `packages/api/src/__tests__/document.service.test.ts` (11 unit tests, mocked repository)
- `packages/api/src/__tests__/session.service.test.ts` (5 unit tests, mocked Redis)
- `packages/api/src/__tests__/authorization.integration.test.ts` (8 HTTP integration tests over live Express server with mocked repositories)
- `packages/collaboration/src/__tests__/collaboration.test.ts` (2 Yjs CRDT convergence & state restoration tests)
- `packages/execution/src/__tests__/executor.test.ts` (3 Docker container spec & security limit tests)
