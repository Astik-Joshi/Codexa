# Codexa — Ultimate Upgrade Audit

## Current Architecture
- **Monorepo:** pnpm workspaces + Turborepo (`@codexa/shared`, `@codexa/api`, `@codexa/collaboration`, `@codexa/execution`, `@codexa/frontend`).
- **Backend:** Express REST API with `Repository → Service → Controller → Router` separation, Prisma ORM (PostgreSQL), and Redis (`SessionService`).
- **Collaboration:** Yjs CRDT WebSocket server (`@codexa/collaboration`).
- **Execution:** Isolated Docker container runner (`@codexa/execution`) with `--network=none`, `--read-only`, `--user nobody`, CPU/memory/PIDs/timeout limits.
- **Frontend:** Next.js 15 App Router with Tailwind CSS.

## Identified Gaps & Prioritized Improvements
1. **Frontend Editor:** Currently uses a plain `<textarea>`; upgrade to `@monaco-editor/react` with language switching, font size controls, minimap toggle, copy/download actions, and execution diagnostics.
2. **Dashboard & Workspace UX:** Add client-side search/filtering for workspaces and documents, plus cleaner empty/loading states.
3. **Execution Service:** Add `express-rate-limit` on `/execute` to prevent container-spawn abuse.
4. **Documentation:** Add `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, `docs/DEVELOPMENT.md`, and `docs/ARCHITECTURE_DECISIONS.md`.
