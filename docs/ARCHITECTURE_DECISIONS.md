# Architecture Decision Records (ADRs)

## ADR-001: Yjs CRDTs over Last-Write-Wins
- **Decision:** Use Yjs binary CRDT updates over WebSockets (`@codexa/collaboration`).
- **Rationale:** Deterministic convergence under concurrent edits without centralized operational-transform locking.

## ADR-002: PostgreSQL as Source of Truth, Redis for Ephemeral State
- **Decision:** Store users, workspaces, memberships, and documents in PostgreSQL via Prisma; store refresh-token state and revocations in Redis.
- **Rationale:** Durable relational integrity for core entities with low-latency TTL-based revocation in Redis.

## ADR-003: Isolated Docker Containers for Code Execution
- **Decision:** Execute user code in ephemeral `docker run --rm --network=none --read-only --user nobody` containers.
- **Rationale:** Isolates untrusted code from the API process, filesystem, network, and application secrets.
