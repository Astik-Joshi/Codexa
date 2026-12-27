import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest"
import http from "node:http"
import jwt from "jsonwebtoken"
import { createApp } from "../app"
import { WorkspaceService } from "../services/workspace.service"
import { DocumentService } from "../services/document.service"
import { WorkspaceRepository } from "../repositories/workspace.repository"
import { DocumentRepository } from "../repositories/document.repository"

describe("Authorization & Security (HTTP Integration)", () => {
  const secret = "test-jwt-secret"
  process.env.JWT_SECRET = secret

  const ownerId = "11111111-1111-4111-8111-111111111111"
  const adminId = "22222222-2222-4222-8222-222222222222"
  const memberId = "33333333-3333-4333-8333-333333333333"
  const viewerId = "44444444-4444-4444-8444-444444444444"
  const outsiderId = "55555555-5555-4555-8555-555555555555"
  const workspaceId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
  const documentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"

  const signToken = (userId: string) =>
    jwt.sign({ userId, email: `${userId}@codexa.dev`, role: "user" }, secret, {
      expiresIn: "1h",
    })

  const workspace = {
    id: workspaceId,
    name: "Engineering",
    description: "Private workspace",
    isPublic: false,
    ownerId,
    createdAt: new Date(),
    updatedAt: new Date(),
    members: [
      { id: "m1", workspaceId, userId: ownerId, role: "OWNER" as const, joinedAt: new Date() },
      { id: "m2", workspaceId, userId: adminId, role: "ADMIN" as const, joinedAt: new Date() },
      { id: "m3", workspaceId, userId: memberId, role: "MEMBER" as const, joinedAt: new Date() },
      { id: "m4", workspaceId, userId: viewerId, role: "VIEWER" as const, joinedAt: new Date() },
    ],
  }

  const doc = {
    id: documentId,
    title: "Secret Design",
    description: null,
    isPrivate: true,
    ownerId: memberId,
    workspaceId,
    yjsState: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    collaborators: [],
  }

  let server: http.Server
  let baseUrl: string
  let mockWorkspaceRepo: Record<string, ReturnType<typeof vi.fn>>
  let mockDocRepo: Record<string, ReturnType<typeof vi.fn>>

  beforeAll(async () => {
    mockWorkspaceRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findAllForUser: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findMember: vi.fn(),
      addMember: vi.fn(),
      updateMemberRole: vi.fn(),
      removeMember: vi.fn(),
    }
    mockDocRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByWorkspace: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }

    const app = createApp({
      workspaceService: new WorkspaceService(mockWorkspaceRepo as unknown as WorkspaceRepository),
      documentService: new DocumentService(
        mockDocRepo as unknown as DocumentRepository,
        mockWorkspaceRepo as unknown as WorkspaceRepository
      ),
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
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mockWorkspaceRepo.findById.mockResolvedValue(workspace)
    mockDocRepo.findById.mockResolvedValue(doc)
  })

  it("rejects unauthenticated access with 401", async () => {
    const res = await fetch(`${baseUrl}/api/workspaces`)
    expect(res.status).toBe(401)
  })

  it("rejects unauthorized workspace access (IDOR) with 403", async () => {
    const res = await fetch(`${baseUrl}/api/workspaces/${workspaceId}`, {
      headers: { Authorization: `Bearer ${signToken(outsiderId)}` },
    })
    expect(res.status).toBe(403)
  })

  it("rejects unauthorized private document access with 403", async () => {
    const res = await fetch(`${baseUrl}/api/documents/${documentId}`, {
      headers: { Authorization: `Bearer ${signToken(viewerId)}` },
    })
    expect(res.status).toBe(403)
  })

  it("enforces VIEWER write restrictions on documents (403)", async () => {
    const res = await fetch(`${baseUrl}/api/documents/${documentId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${signToken(viewerId)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: "Tampered" }),
    })
    expect(res.status).toBe(403)
  })

  it("enforces MEMBER restrictions on workspace updates (403)", async () => {
    const res = await fetch(`${baseUrl}/api/workspaces/${workspaceId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${signToken(memberId)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: "Hijacked" }),
    })
    expect(res.status).toBe(403)
  })

  it("prevents ADMIN from deleting workspace (owner-only, 403)", async () => {
    const res = await fetch(`${baseUrl}/api/workspaces/${workspaceId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${signToken(adminId)}` },
    })
    expect(res.status).toBe(403)
  })

  it("prevents ADMIN privilege escalation to OWNER (403)", async () => {
    mockWorkspaceRepo.findMember.mockResolvedValue(null)
    const res = await fetch(`${baseUrl}/api/workspaces/${workspaceId}/members`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${signToken(adminId)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userId: outsiderId, role: "OWNER" }),
    })
    expect(res.status).toBe(403)
  })

  it("allows OWNER to delete workspace (200)", async () => {
    mockWorkspaceRepo.delete.mockResolvedValue(undefined)
    const res = await fetch(`${baseUrl}/api/workspaces/${workspaceId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${signToken(ownerId)}` },
    })
    expect(res.status).toBe(200)
  })
})
