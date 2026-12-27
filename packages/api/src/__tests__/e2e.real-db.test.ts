import { describe, it, expect, beforeAll, afterAll } from "vitest"
import http from "node:http"
import { PrismaClient } from "@prisma/client"
import Redis from "ioredis"
import { createApp } from "../app"
import { SessionService } from "../services/session.service"
import { AuthService } from "../services/auth.service"
import { WorkspaceRepository } from "../repositories/workspace.repository"
import { WorkspaceService } from "../services/workspace.service"
import { DocumentRepository } from "../repositories/document.repository"
import { DocumentService } from "../services/document.service"

const RUN_REAL_DB = process.env.RUN_REAL_DB === "true"

describe.skipIf(!RUN_REAL_DB)("Real PostgreSQL + Redis + HTTP Integration", () => {
  let prisma: PrismaClient
  let redis: Redis
  let server: http.Server
  let baseUrl: string

  const emailA = `owner-${Date.now()}@codexa.dev`
  const emailB = `member-${Date.now()}@codexa.dev`
  const password = "StrongPassword123!"

  beforeAll(async () => {
    prisma = new PrismaClient()
    redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379")
    const sessionService = new SessionService(redis)
    const authService = new AuthService(prisma, sessionService)
    const workspaceRepo = new WorkspaceRepository(prisma)
    const workspaceService = new WorkspaceService(workspaceRepo)
    const documentRepo = new DocumentRepository(prisma)
    const documentService = new DocumentService(documentRepo, workspaceRepo)

    const app = createApp({
      authService,
      workspaceService,
      documentService,
      isTokenRevoked: (tokenId) => sessionService.isTokenRevoked(tokenId),
    })

    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as { port: number }
        baseUrl = `http://127.0.0.1:${addr.port}`
        resolve()
      })
    })
  })

  afterAll(async () => {
    await prisma.document.deleteMany({ where: { owner: { email: { in: [emailA, emailB] } } } })
    await prisma.workspaceMember.deleteMany({ where: { user: { email: { in: [emailA, emailB] } } } })
    await prisma.workspace.deleteMany({ where: { owner: { email: { in: [emailA, emailB] } } } })
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } })
    await prisma.$disconnect()
    await redis.quit()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  it("executes full auth, workspace, membership, document, and Redis revocation lifecycle", async () => {
    // 1. Register User A
    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailA, password, name: "Owner A" }),
    })
    expect(regA.status).toBe(201)
    const regAData = (await regA.json()) as {
      data: { user: { id: string; password?: string }; accessToken: string; refreshToken: string }
    }
    expect(regAData.data.user.password).toBeUndefined()
    const tokenA = regAData.data.accessToken

    // 2. Register User B
    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailB, password, name: "Member B" }),
    })
    expect(regB.status).toBe(201)
    const regBData = (await regB.json()) as {
      data: { user: { id: string }; accessToken: string }
    }
    const userBId = regBData.data.user.id
    const tokenB = regBData.data.accessToken

    // 3. Refresh token rotation
    const refreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: regAData.data.refreshToken }),
    })
    expect(refreshRes.status).toBe(200)

    // 4. Create Workspace
    const wsRes = await fetch(`${baseUrl}/api/workspaces`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Real DB Workspace", isPublic: false }),
    })
    expect(wsRes.status).toBe(201)
    const wsData = (await wsRes.json()) as { data: { workspace: { id: string } } }
    const workspaceId = wsData.data.workspace.id

    // 5. Add User B as VIEWER & prevent duplicate
    const addMemberRes = await fetch(`${baseUrl}/api/workspaces/${workspaceId}/members`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({ userId: userBId, role: "VIEWER" }),
    })
    expect(addMemberRes.status).toBe(201)

    const dupRes = await fetch(`${baseUrl}/api/workspaces/${workspaceId}/members`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({ userId: userBId, role: "VIEWER" }),
    })
    expect(dupRes.status).toBe(409)

    // 6. VIEWER cannot create document (403)
    const viewerDocRes = await fetch(`${baseUrl}/api/workspaces/${workspaceId}/documents`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenB}`, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Blocked.ts" }),
    })
    expect(viewerDocRes.status).toBe(403)

    // 7. Owner creates document & renames it
    const docRes = await fetch(`${baseUrl}/api/workspaces/${workspaceId}/documents`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "main.ts" }),
    })
    expect(docRes.status).toBe(201)
    const docId = ((await docRes.json()) as { data: { document: { id: string } } }).data.document.id

    const renameRes = await fetch(`${baseUrl}/api/documents/${docId}/rename`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({ title: "index.ts" }),
    })
    expect(renameRes.status).toBe(200)

    // 8. Logout revokes access token in Redis
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
    expect(logoutRes.status).toBe(200)

    const afterLogoutRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    })
    expect(afterLogoutRes.status).toBe(401)
  })
})
