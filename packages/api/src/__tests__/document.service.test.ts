import { describe, it, expect, vi, beforeEach } from "vitest"
import { DocumentService } from "../services/document.service"
import { DocumentRepository } from "../repositories/document.repository"
import { WorkspaceRepository } from "../repositories/workspace.repository"
import { ForbiddenError, NotFoundError } from "../utils/errors"

describe("DocumentService (Unit)", () => {
  let mockDocRepo: {
    create: ReturnType<typeof vi.fn>
    findById: ReturnType<typeof vi.fn>
    findByWorkspace: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
  }
  let mockWorkspaceRepo: {
    findById: ReturnType<typeof vi.fn>
  }
  let service: DocumentService

  const ownerId = "11111111-1111-4111-8111-111111111111"
  const adminId = "22222222-2222-4222-8222-222222222222"
  const memberId = "33333333-3333-4333-8333-333333333333"
  const viewerId = "44444444-4444-4444-8444-444444444444"
  const outsiderId = "55555555-5555-4555-8555-555555555555"
  const workspaceId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
  const documentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"

  const workspace = {
    id: workspaceId,
    name: "Engineering",
    description: null,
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

  const baseDoc = {
    id: documentId,
    title: "Architecture Spec",
    description: "Phase 2 design",
    isPrivate: false,
    ownerId: memberId,
    workspaceId,
    yjsState: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    collaborators: [],
  }

  beforeEach(() => {
    mockDocRepo = {
      create: vi.fn(),
      findById: vi.fn(),
      findByWorkspace: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    }
    mockWorkspaceRepo = {
      findById: vi.fn(),
    }
    service = new DocumentService(
      mockDocRepo as unknown as DocumentRepository,
      mockWorkspaceRepo as unknown as WorkspaceRepository
    )
  })

  describe("createDocument", () => {
    it("allows MEMBER, ADMIN, OWNER to create a document in workspace", async () => {
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)
      mockDocRepo.create.mockResolvedValue(baseDoc)

      const doc = await service.createDocument(memberId, {
        title: "Architecture Spec",
        description: "Phase 2 design",
        isPrivate: false,
        workspaceId,
      })

      expect(doc.id).toBe(documentId)
      expect(mockDocRepo.create).toHaveBeenCalled()
    })

    it("forbids VIEWER from creating a document in workspace", async () => {
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      await expect(
        service.createDocument(viewerId, {
          title: "Blocked",
          isPrivate: false,
          workspaceId,
        })
      ).rejects.toThrow(ForbiddenError)
    })

    it("throws NotFoundError if workspace does not exist", async () => {
      mockWorkspaceRepo.findById.mockResolvedValue(null)

      await expect(
        service.createDocument(memberId, {
          title: "Missing WS",
          isPrivate: false,
          workspaceId,
        })
      ).rejects.toThrow(NotFoundError)
    })
  })

  describe("listWorkspaceDocuments", () => {
    it("lists documents for workspace members", async () => {
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)
      mockDocRepo.findByWorkspace.mockResolvedValue([baseDoc])

      const docs = await service.listWorkspaceDocuments(workspaceId, viewerId)
      expect(docs).toHaveLength(1)
    })

    it("forbids non-members from listing private workspace documents", async () => {
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      await expect(
        service.listWorkspaceDocuments(workspaceId, outsiderId)
      ).rejects.toThrow(ForbiddenError)
    })
  })

  describe("getDocument", () => {
    it("allows workspace VIEWER to read non-private document", async () => {
      mockDocRepo.findById.mockResolvedValue(baseDoc)
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      const doc = await service.getDocument(documentId, viewerId)
      expect(doc.id).toBe(documentId)
    })

    it("forbids non-owner/non-collaborator from reading private document", async () => {
      mockDocRepo.findById.mockResolvedValue({ ...baseDoc, isPrivate: true })
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      await expect(service.getDocument(documentId, viewerId)).rejects.toThrow(ForbiddenError)
    })
  })

  describe("updateDocument & renameDocument", () => {
    it("allows document owner to update metadata and rename", async () => {
      mockDocRepo.findById.mockResolvedValue(baseDoc)
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)
      mockDocRepo.update.mockResolvedValue({ ...baseDoc, title: "Renamed Spec" })

      const updated = await service.renameDocument(documentId, memberId, "Renamed Spec")
      expect(updated.title).toBe("Renamed Spec")
    })

    it("forbids VIEWER from updating or renaming document", async () => {
      mockDocRepo.findById.mockResolvedValue(baseDoc)
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      await expect(
        service.updateDocument(documentId, viewerId, { description: "Nope" })
      ).rejects.toThrow(ForbiddenError)

      await expect(
        service.renameDocument(documentId, viewerId, "Nope")
      ).rejects.toThrow(ForbiddenError)
    })
  })

  describe("deleteDocument", () => {
    it("allows document owner or workspace ADMIN/OWNER to delete document", async () => {
      mockDocRepo.findById.mockResolvedValue(baseDoc)
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)
      mockDocRepo.delete.mockResolvedValue(undefined)

      await service.deleteDocument(documentId, adminId)
      expect(mockDocRepo.delete).toHaveBeenCalledWith(documentId)
    })

    it("forbids VIEWER from deleting document", async () => {
      mockDocRepo.findById.mockResolvedValue(baseDoc)
      mockWorkspaceRepo.findById.mockResolvedValue(workspace)

      await expect(service.deleteDocument(documentId, viewerId)).rejects.toThrow(ForbiddenError)
    })
  })
})
