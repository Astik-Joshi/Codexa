import {
  CommentRepository,
  CreateCommentInput,
} from "../repositories/comment.repository"
import { DocumentRepository } from "../repositories/document.repository"
import { ForbiddenError, NotFoundError } from "../utils/errors"
import { DocumentService } from "./document.service"

export class CommentService {
  constructor(
    private readonly commentRepo: CommentRepository,
    private readonly documentService: DocumentService,
    private readonly docRepo: DocumentRepository
  ) {}

  async listComments(documentId: string, userId: string) {
    await this.documentService.getDocument(documentId, userId)
    return this.commentRepo.findByDocument(documentId)
  }

  async createComment(userId: string, input: Omit<CreateCommentInput, "userId">) {
    const { documentId, parentId } = input

    // Anyone who can read the document can participate in discussion.
    await this.documentService.getDocument(documentId, userId)

    if (parentId) {
      const parent = await this.commentRepo.findById(parentId)
      if (!parent || parent.documentId !== documentId) {
        throw new NotFoundError("Parent comment not found", "COMMENT_NOT_FOUND")
      }
    }

    return this.commentRepo.create({
      content: input.content,
      documentId,
      userId,
      parentId,
    })
  }

  async deleteComment(commentId: string, userId: string) {
    const comment = await this.commentRepo.findById(commentId)
    if (!comment) {
      throw new NotFoundError("Comment not found", "COMMENT_NOT_FOUND")
    }

    const doc = await this.docRepo.findById(comment.documentId)
    if (!doc) {
      throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND")
    }

    const isAuthor = comment.userId === userId
    const isDocOwner = doc.ownerId === userId
    const isCollabAdmin =
      doc.collaborators.some(
        (c) => c.userId === userId && c.permission === "admin"
      ) ?? false

    if (!isAuthor && !isDocOwner && !isCollabAdmin) {
      throw new ForbiddenError(
        "You do not have permission to delete this comment",
        "COMMENT_FORBIDDEN"
      )
    }

    await this.commentRepo.delete(commentId)
  }
}
