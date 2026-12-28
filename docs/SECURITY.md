# Codexa Security Model

## Authentication & Sessions
- **Password Hashing:** `bcryptjs` with 12 salt rounds; password hashes are never returned in API responses.
- **JWT Separation:** Access tokens (`JWT_SECRET`, 15m TTL) and refresh tokens (`JWT_REFRESH_SECRET`, 30d TTL) use separate secrets.
- **Token Revocation:** Redis `SessionService` tracks active refresh tokens and revoked `tokenId`s on logout and rotation.

## Authorization & RBAC
- Server-side `WorkspaceService` and `DocumentService` enforce `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER` roles.
- IDOR and privilege-escalation checks prevent non-members from accessing private workspaces/documents and prevent `ADMIN`s from assigning `OWNER` or deleting workspaces.

## Code Execution Isolation
- Untrusted code never runs inside `@codexa/api` or `@codexa/collaboration`.
- `@codexa/execution` spawns ephemeral Docker containers with:
  - `--network=none`
  - `--read-only`
  - `--user nobody` (UID `65534`)
  - `--memory=64m..512m` (clamped server-side)
  - `--cpus=0.5`, `--pids-limit=64`, and `SIGKILL` + `docker rm -f` timeout enforcement.
- **Residual Risk:** Standard Docker containers share the host kernel; for multi-tenant untrusted production workloads, use gVisor (`--runtime=runsc`) or Firecracker microVMs.
