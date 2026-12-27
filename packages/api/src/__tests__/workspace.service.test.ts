import { describe, it, expect, vi, beforeEach } from "vitest"
import { WorkspaceService } from "../services/workspace.service"
import { WorkspaceRepository } from "../repositories/workspace.repository"
import { ConflictError, ForbiddenError, NotFoundError } from "../utils/errors"

describe("WorkspaceService (Unit)", () => {
  let mockRepo: {
    create: ReturnType<typeof vi.fn>
    findById: ReturnType<typeof vi.fn>
    findAllForUser: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    findMember: ReturnType<typeof vi.fn>
    addMember: ReturnType<typeof vi.fn>
    updateMemberRole: ReturnType<typeof vi.fn>
    removeMember: ReturnType<typeof vi.fn>
  }
  let service: WorkspaceService

  const ownerId = "11111111-1111-4111-8111-111111111111"
  const adminId = "22222222-2222-4222-8222-222222222222"
  const memberId = "33333333-3333-4333-8333-333333333333"
  const viewerId = "44444444-4444-4444-8444-444444444444"
  const outsiderId = "55555555-5555-4555-8555-555555555555"
  const workspaceId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"

  const baseWorkspace = {
    id: workspaceId,
    name: "Engineering",
    description: "Core eng workspace",
    isPublic: false,
    ownerId,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    members: [
      { id: "m1", workspaceId, userId: ownerId, role: "OWNER" as const, joinedAt: new Date() },
      { id: "m2", workspaceId, userId: adminId, role: "ADMIN" as const, joinedAt: new Date() },
      { id: "m3", workspaceId, userId: memberId, role: "MEMBER" as const, joinedAt: new Date() },
      { id: "m4", workspaceId, userId: viewerId, role: "VIEWER" as const, joinedAt: new Date() },
    ],
  }

  beforeEach(() => {
    mockRepo = {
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
    service = new WorkspaceService(mockRepo as unknown as WorkspaceRepository)
  })

  describe("createWorkspace", () => {
    it("creates a workspace and assigns creator as OWNER", async () => {
      mockRepo.create.mockResolvedValue(baseWorkspace)

      const result = await service.createWorkspace(ownerId, {
        name: "Engineering",
        description: "Core eng workspace",
        isPublic: false,
      })

      expect(mockRepo.create).toHaveBeenCalledWith({
        name: "Engineering",
        description: "Core eng workspace",
        isPublic: false,
        ownerId,
      })
      expect(result.id).toBe(workspaceId)
    })
  })

  describe("listWorkspaces", () => {
    it("lists workspaces accessible to the user", async () => {
      mockRepo.findAllForUser.mockResolvedValue([baseWorkspace])

      const result = await service.listWorkspaces(memberId)

      expect(mockRepo.findAllForUser).toHaveBeenCalledWith(memberId)
      expect(result).toHaveLength(1)
    })
  })

  describe("getWorkspace", () => {
    it("returns workspace for a member", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)

      const result = await service.getWorkspace(workspaceId, viewerId)
      expect(result.id).toBe(workspaceId)
    })

    it("throws NotFoundError when workspace does not exist", async () => {
      mockRepo.findById.mockResolvedValue(null)

      await expect(service.getWorkspace(workspaceId, ownerId)).rejects.toThrow(NotFoundError)
    })

    it("throws ForbiddenError for non-member on private workspace", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)

      await expect(service.getWorkspace(workspaceId, outsiderId)).rejects.toThrow(ForbiddenError)
    })

    it("allows non-member to view public workspace", async () => {
      mockRepo.findById.mockResolvedValue({ ...baseWorkspace, isPublic: true })

      const result = await service.getWorkspace(workspaceId, outsiderId)
      expect(result.id).toBe(workspaceId)
    })
  })

  describe("updateWorkspace", () => {
    it("allows OWNER and ADMIN to update workspace", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)
      mockRepo.update.mockResolvedValue({ ...baseWorkspace, name: "Platform" })

      const updated = await service.updateWorkspace(workspaceId, adminId, { name: "Platform" })
      expect(updated.name).toBe("Platform")
    })

    it("forbids MEMBER and VIEWER from updating workspace", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)

      await expect(
        service.updateWorkspace(workspaceId, memberId, { name: "Hacked" })
      ).rejects.toThrow(ForbiddenError)

      await expect(
        service.updateWorkspace(workspaceId, viewerId, { name: "Hacked" })
      ).rejects.toThrow(ForbiddenError)
    })
  })

  describe("deleteWorkspace", () => {
    it("allows OWNER to delete workspace", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)
      mockRepo.delete.mockResolvedValue(undefined)

      await service.deleteWorkspace(workspaceId, ownerId)
      expect(mockRepo.delete).toHaveBeenCalledWith(workspaceId)
    })

    it("forbids ADMIN, MEMBER, and VIEWER from deleting workspace", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)

      await expect(service.deleteWorkspace(workspaceId, adminId)).rejects.toThrow(ForbiddenError)
      await expect(service.deleteWorkspace(workspaceId, memberId)).rejects.toThrow(ForbiddenError)
      await expect(service.deleteWorkspace(workspaceId, viewerId)).rejects.toThrow(ForbiddenError)
    })
  })

  describe("member management", () => {
    it("prevents duplicate membership when adding an existing member", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)
      mockRepo.findMember.mockResolvedValue({
        id: "m3",
        workspaceId,
        userId: memberId,
        role: "MEMBER",
      })

      await expect(
        service.addMember(workspaceId, ownerId, { userId: memberId, role: "MEMBER" })
      ).rejects.toThrow(ConflictError)
    })

    it("allows ADMIN to add a new MEMBER or VIEWER", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)
      mockRepo.findMember.mockResolvedValue(null)
      mockRepo.addMember.mockResolvedValue({
        id: "m5",
        workspaceId,
        userId: outsiderId,
        role: "MEMBER",
        joinedAt: new Date(),
      })

      const added = await service.addMember(workspaceId, adminId, {
        userId: outsiderId,
        role: "MEMBER",
      })
      expect(added.userId).toBe(outsiderId)
      expect(added.role).toBe("MEMBER")
    })

    it("prevents ADMIN from assigning OWNER role", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)
      mockRepo.findMember.mockResolvedValue(null)

      await expect(
        service.addMember(workspaceId, adminId, { userId: outsiderId, role: "OWNER" })
      ).rejects.toThrow(ForbiddenError)
    })

    it("prevents removing the workspace OWNER", async () => {
      mockRepo.findById.mockResolvedValue(baseWorkspace)

      await expect(
        service.removeMember(workspaceId, ownerId, ownerId)
      ).rejects.toThrow(ForbiddenError)
    })
  })
})
