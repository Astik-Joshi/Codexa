# Codexa Architecture

## Request & Data Flows

### 1. REST API Flow
`Browser → Next.js Frontend → Express API (Zod + JWT + RBAC) → PostgreSQL (Prisma) / Redis`
- **Authentication:** `AuthService` issues short-lived JWT access tokens (15m) and 30-day refresh tokens stored in Redis (`SessionService`).
- **Authorization:** `WorkspaceService` and `DocumentService` enforce `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER` permissions server-side.

### 2. Real-Time Collaboration Flow
`Browser (Y.Doc) ↔ WebSocket (@codexa/collaboration) ↔ CollaborationRoomManager`
- Clients exchange binary Yjs CRDT updates over WebSockets.
- Concurrent edits merge deterministically without last-write-wins data loss.

### 3. Code Execution Flow
`Browser → Execution Service (@codexa/execution) → Docker Container → stdout/stderr/exitCode`
- Code is executed exclusively inside ephemeral `--rm --network=none --read-only --user nobody` containers with CPU, memory, PID, and timeout limits.
