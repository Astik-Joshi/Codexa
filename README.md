# Codexa

**Build Together. Ship Anywhere.**

Codexa is a browser-based collaborative development environment where developers can create workspaces, manage documents, collaborate in real time using Yjs CRDTs, and execute code inside isolated Docker containers.

---

## System Architecture

```mermaid
flowchart LR
  Browser["Next.js Frontend (:3000)"]
  API["Express REST API (:3001)"]
  Collab["Yjs WebSocket Service (:3002)"]
  Exec["Docker Execution Service (:3003)"]
  PG[("PostgreSQL (:5432)")]
  Redis[("Redis (:6379)")]
  Docker["Isolated Docker Containers\n(--network=none, --read-only, nobody)"]

  Browser -->|"HTTPS / JWT"| API
  Browser <-->|"WebSocket / Yjs Binary"| Collab
  Browser -->|"POST /execute"| Exec
  API -->|"Prisma ORM"| PG
  API -->|"Refresh Tokens & Revocation"| Redis
  Exec -->|"spawn docker run"| Docker
```

---

## Core Features

- **Authentication & Sessions:** Registration, login, bcrypt password hashing, JWT access tokens, Redis-backed refresh-token rotation, and token revocation on logout.
- **Workspace RBAC:** `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER` roles with server-side IDOR protection and duplicate-membership prevention.
- **Real-Time Collaboration:** Yjs CRDT synchronization over WebSockets (`@codexa/collaboration`) supporting concurrent multi-user edits and state recovery.
- **Isolated Code Execution:** Ephemeral Docker containers (`@codexa/execution`) with `--network=none`, `--read-only`, `--user nobody`, `--pids-limit=64`, `--cpus=0.5`, and clamped memory limits (`64MB–512MB`).
- **Dark Developer UI:** Next.js 15 App Router frontend (`@codexa/frontend`) with workspace management, document explorer, live editor, and terminal output.

---

## Monorepo Structure

```text
packages/
├── api/            # Express REST API, Prisma ORM, Redis SessionService, RBAC
├── collaboration/  # Yjs CRDT WebSocket server & room manager
├── execution/      # Isolated Docker code execution service
├── frontend/       # Next.js 15 App Router UI
└── shared/         # Shared TypeScript types and Zod validation schemas
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+
- Docker (for PostgreSQL, Redis, and isolated code execution)

### Quick Start (Docker Compose)
```bash
cp .env.example .env
docker compose up -d
```

### Local Development
```bash
pnpm install --frozen-lockfile
pnpm --filter @codexa/shared build
pnpm --filter @codexa/api exec prisma generate
pnpm --filter @codexa/api exec prisma db push
```

Start each service in separate terminals:
```bash
npx tsx packages/api/src/index.ts
npx tsx packages/collaboration/src/index.ts
npx tsx packages/execution/src/index.ts
pnpm --filter @codexa/frontend dev
```

---

## Testing

```bash
# API unit & HTTP integration tests
pnpm --filter @codexa/api test

# Real PostgreSQL + Redis + HTTP integration test
RUN_REAL_DB=true DATABASE_URL=postgresql://codexa:codexa_dev_pw@localhost:5433/codexa_test REDIS_URL=redis://localhost:6379 pnpm --filter @codexa/api test

# Collaboration CRDT & WebSocket integration tests
pnpm --filter @codexa/collaboration test

# Docker execution isolation & runtime tests
pnpm --filter @codexa/execution test

# Two-browser + Docker Playwright E2E
node packages/frontend/e2e.mjs
```

---

## Known Limitations

- WebSocket collaboration currently uses `documentId` room routing without JWT verification on the WebSocket upgrade handshake.
- Document `yjsState` persistence hooks are implemented in `CollaborationRoomManager` and `schema.prisma`, but periodic background flushing to PostgreSQL is not yet wired in the standalone collaboration process.
- Docker execution runs via `docker run` CLI; for multi-tenant untrusted workloads in production, stronger sandboxing (e.g., gVisor or Firecracker) is recommended.
