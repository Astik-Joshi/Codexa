import { describe, it, expect, vi, beforeEach } from "vitest"
import { CommentService } from "../services/comment.service"
import { CommentRepository } from "../repositories/comment.repository"
import { DocumentRepository } from "../repositories/document.repository"
import { DocumentService } from "../services/document.service"
import { WorkspaceRepository } from "../repositories/workspace.repository"
import { ForbiddenError, NotFoundError } from "../utils/errors"

describe("CommentService (Unit)", () => {
  let mockCommentRepo: {
    findByDocument: ReturnType<typeof vi.fn>
    findById: ReturnType<typeof vi.fn>
    create: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
  }
  let mockDocRepo: {
    findById: ReturnType<typeof vi.fn>
  }
  let mockDocumentService: {
    getDocument: ReturnType<typeof vi.fn>
  }
  let service: CommentService

  const authorId = "11111111-1111-4111-8111-111111111111"
  const docOwnerId = "22222222-2222-4222-8222-222222222222"
  const collabAdminId = "33333333-3333-4333-8333-333333333333"
  const outsiderId = "55555555-5555-4555-8555-555555555555"
  const workspaceId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
  const documentId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
  const otherDocumentId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"

  const baseComment = {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    content: "Looks good to me",
    documentId,
    userId: authorId,
    parentId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const document = {
    id: documentId,
    title: "Architecture Spec",
    description: null,
    isPrivate: false,
    ownerId: docOwnerId,
    workspaceId,
    yjsState: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    collaborators: [
      {
        id: "col1",
        documentId,
        userId: collabAdminId,
        permission: "admin" as const,
        createdAt: new Date(),
      },
    ],
  }

  beforeEach(() => {
    mockCommentRepo = {
      findByDocument: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    }
    mockDocRepo = {
      findById: vi.fn(),
    }
    mockDocumentService = {
      getDocument: vi.fn(),
    }
    service = new CommentService(
      mockCommentRepo as unknown as CommentRepository,
      mockDocumentService as unknown as DocumentService,
      mockDocRepo as unknown as DocumentRepository
    )
  })

  describe("listComments", () => {
    it("returns comments when the user can access the document", async () => {
      // Arrange
      mockDocumentService.getDocument.mockResolvedValue(document)
      mockCommentRepo.findByDocument.mockResolvedValue([baseComment])

      // Act
      const comments = await service.listComments(documentId, authorId)

      // Assert
      expect(comments).toHaveLength(1)
      expect(mockCommentRepo.findByDocument).toHaveBeenCalledWith(documentId)
    })

    it("propagates ForbiddenError when document access is denied", async () => {
      // Arrange
      mockDocumentService.getDocument.mockRejectedValue(
        new ForbiddenError("You do not have access to this document", "DOCUMENT_FORBIDDEN")
      )

      // Act & Assert
      await expect(service.listComments(documentId, outsiderId)).rejects.toThrow(ForbiddenError)
      expect(mockCommentRepo.findByDocument).not.toHaveBeenCalled()
    })

    it("propagates NotFoundError when the document does not exist", async () => {
      // Arrange
      mockDocumentService.getDocument.mockRejectedValue(
        new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND")
      )

      // Act & Assert
      await expect(service.listComments(documentId, authorId)).rejects.toThrow(NotFoundError)
    })
  })

  describe("createComment", () => {
    it("creates a comment when the user can access the document", async () => {
      // Arrange
      mockDocumentService.getDocument.mockResolvedValue(document)
      mockCommentRepo.create.mockResolvedValue(baseComment)

      // Act
      const created = await service.createComment(authorId, {
        content: "Looks good to me",
        documentId,
      })

      // Assert
      expect(created.id).toBe(baseComment.id)
      expect(mockCommentRepo.create).toHaveBeenCalledWith({
        content: "Looks good to me",
        documentId,
        userId: authorId,
        parentId: undefined,
      })
    })

    it("propagates ForbiddenError when the user cannot access the document", async () => {
      // Arrange
      mockDocumentService.getDocument.mockRejectedValue(
        new ForbiddenError("You do not have access to this document", "DOCUMENT_FORBIDDEN")
      )

      // Act & Assert
      await expect(
        service.createComment(outsiderId, { content: "hi", documentId })
      ).rejects.toThrow(ForbiddenError)
      expect(mockCommentRepo.create).not.toHaveBeenCalled()
    })

    it("accepts a parentId that exists in the same document", async () => {
      // Arrange
      const parent = { ...baseComment, id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" }
      mockDocumentService.getDocument.mockResolvedValue(document)
      mockCommentRepo.findById.mockResolvedValue(parent)
      mockCommentRepo.create.mockResolvedValue({ ...baseComment, parentId: parent.id })

      // Act
      await service.createComment(authorId, {
        content: "reply",
        documentId,
        parentId: parent.id,
      })

      // Assert
      expect(mockCommentRepo.findById).toHaveBeenCalledWith(parent.id)
      expect(mockCommentRepo.create).toHaveBeenCalledWith({
        content: "reply",
        documentId,
        userId: authorId,
        parentId: parent.id,
      })
    })

    it("throws NotFoundError when the parent comment does not exist", async () => {
      // Arrange
      mockDocumentService.getDocument.mockResolvedValue(document)
      mockCommentRepo.findById.mockResolvedValue(null)

      // Act & Assert
      await expect(
        service.createComment(authorId, {
          content: "reply",
          documentId,
          parentId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
        })
      ).rejects.toThrow(NotFoundError)
      expect(mockCommentRepo.create).not.toHaveBeenCalled()
    })

    it("throws NotFoundError when the parent comment belongs to a different document", async () => {
      // Arrange
      const parentInOtherDoc = { ...baseComment, documentId: otherDocumentId }
      mockDocumentService.getDocument.mockResolvedValue(document)
      mockCommentRepo.findById.mockResolvedValue(parentInOtherDoc)

      // Act & Assert
      await expect(
        service.createComment(authorId, {
          content: "reply",
          documentId,
          parentId: parentInOtherDoc.id,
        })
      ).rejects.toThrow(NotFoundError)
      expect(mockCommentRepo.create).not.toHaveBeenCalled()
    })
  })

  describe("deleteComment", () => {
    it("allows the comment author to delete their own comment", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(baseComment)
      mockDocRepo.findById.mockResolvedValue(document)
      mockCommentRepo.delete.mockResolvedValue(undefined)

      // Act
      await service.deleteComment(baseComment.id, authorId)

      // Assert
      expect(mockCommentRepo.delete).toHaveBeenCalledWith(baseComment.id)
    })

    it("allows the document owner to delete any comment on their document", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(baseComment)
      mockDocRepo.findById.mockResolvedValue(document)
      mockCommentRepo.delete.mockResolvedValue(undefined)

      // Act
      await service.deleteComment(baseComment.id, docOwnerId)

      // Assert
      expect(mockCommentRepo.delete).toHaveBeenCalledWith(baseComment.id)
    })

    it("allows a collaborator admin to delete a comment", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(baseComment)
      mockDocRepo.findById.mockResolvedValue(document)
      mockCommentRepo.delete.mockResolvedValue(undefined)

      // Act
      await service.deleteComment(baseComment.id, collabAdminId)

      // Assert
      expect(mockCommentRepo.delete).toHaveBeenCalledWith(baseComment.id)
    })

    it("throws ForbiddenError for a user who is neither author, owner, nor admin", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(baseComment)
      mockDocRepo.findById.mockResolvedValue(document)

      // Act & Assert
      await expect(service.deleteComment(baseComment.id, outsiderId)).rejects.toThrow(
        ForbiddenError
      )
      expect(mockCommentRepo.delete).not.toHaveBeenCalled()
    })

    it("throws NotFoundError when the comment does not exist", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(null)

      // Act & Assert
      await expect(
        service.deleteComment("dddddddd-dddd-4ddd-8ddd-dddddddddddd", authorId)
      ).rejects.toThrow(NotFoundError)
      expect(mockCommentRepo.delete).not.toHaveBeenCalled()
    })

    it("throws NotFoundError when the comment's document no longer exists", async () => {
      // Arrange
      mockCommentRepo.findById.mockResolvedValue(baseComment)
      mockDocRepo.findById.mockResolvedValue(null)

      // Act & Assert
      await expect(service.deleteComment(baseComment.id, authorId)).rejects.toThrow(NotFoundError)
      expect(mockCommentRepo.delete).not.toHaveBeenCalled()
    })
  })
})
