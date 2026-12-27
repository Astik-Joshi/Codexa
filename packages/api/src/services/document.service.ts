import { WorkspaceRole } from "@prisma/client"
import {
  DocumentRepository,
  DocumentWithCollaborators,
  UpdateDocumentInput,
} from "../repositories/document.repository"
import {
  WorkspaceRepository,
  WorkspaceWithMembersRecord,
} from "../repositories/workspace.repository"
import { ForbiddenError, NotFoundError } from "../utils/errors"

export class DocumentService {
  constructor(
    private readonly docRepo: DocumentRepository,
    private readonly workspaceRepo: WorkspaceRepository
  ) {}

  private getWorkspaceRole(
    workspace: WorkspaceWithMembersRecord,
    userId: string
  ): WorkspaceRole | null {
    if (workspace.ownerId === userId) return "OWNER"
    const member = workspace.members.find((m) => m.userId === userId)
    return member ? member.role : null
  }

  private isCollaborator(
    doc: DocumentWithCollaborators,
    userId: string,
    required?: ("read" | "write" | "admin")[]
  ): boolean {
    const collab = doc.collaborators.find((c) => c.userId === userId)
    if (!collab) return false
    if (!required) return true
    return required.includes(collab.permission)
  }

  async createDocument(
    userId: string,
    input: {
      title: string
      description?: string
      isPrivate?: boolean
      workspaceId?: string
    }
  ): Promise<DocumentWithCollaborators> {
    if (input.workspaceId) {
      const workspace = await this.workspaceRepo.findById(input.workspaceId)
      if (!workspace) {
        throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
      }

      const role = this.getWorkspaceRole(workspace, userId)
      if (!role || role === "VIEWER") {
        throw new ForbiddenError(
          "You do not have permission to create documents in this workspace",
          "DOCUMENT_FORBIDDEN"
        )
      }
    }

    return this.docRepo.create({
      title: input.title,
      description: input.description,
      isPrivate: input.isPrivate ?? false,
      ownerId: userId,
      workspaceId: input.workspaceId,
    })
  }

  async listWorkspaceDocuments(
    workspaceId: string,
    userId: string
  ): Promise<DocumentWithCollaborators[]> {
    const workspace = await this.workspaceRepo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const role = this.getWorkspaceRole(workspace, userId)
    if (!role && !workspace.isPublic) {
      throw new ForbiddenError("You do not have access to this workspace", "WORKSPACE_FORBIDDEN")
    }

    const docs = await this.docRepo.findByWorkspace(workspaceId)
    return docs.filter(
      (doc) =>
        !doc.isPrivate ||
        doc.ownerId === userId ||
        this.isCollaborator(doc, userId) ||
        role === "OWNER" ||
        role === "ADMIN"
    )
  }

  async getDocument(documentId: string, userId: string): Promise<DocumentWithCollaborators> {
    const doc = await this.docRepo.findById(documentId)
    if (!doc) {
      throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND")
    }

    if (doc.ownerId === userId || this.isCollaborator(doc, userId)) {
      return doc
    }

    if (doc.workspaceId) {
      const workspace = await this.workspaceRepo.findById(doc.workspaceId)
      if (workspace) {
        const role = this.getWorkspaceRole(workspace, userId)
        if (role && (!doc.isPrivate || role === "OWNER" || role === "ADMIN")) {
          return doc
        }
        if (workspace.isPublic && !doc.isPrivate) {
          return doc
        }
      }
    } else if (!doc.isPrivate) {
      return doc
    }

    throw new ForbiddenError("You do not have access to this document", "DOCUMENT_FORBIDDEN")
  }

  async updateDocument(
    documentId: string,
    userId: string,
    input: UpdateDocumentInput
  ): Promise<DocumentWithCollaborators> {
    const doc = await this.docRepo.findById(documentId)
    if (!doc) {
      throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND")
    }

    const canWrite = await this.canWriteDocument(doc, userId)
    if (!canWrite) {
      throw new ForbiddenError("You do not have permission to update this document", "DOCUMENT_FORBIDDEN")
    }

    return this.docRepo.update(documentId, input)
  }

  async renameDocument(
    documentId: string,
    userId: string,
    title: string
  ): Promise<DocumentWithCollaborators> {
    return this.updateDocument(documentId, userId, { title })
  }

  async deleteDocument(documentId: string, userId: string): Promise<void> {
    const doc = await this.docRepo.findById(documentId)
    if (!doc) {
      throw new NotFoundError("Document not found", "DOCUMENT_NOT_FOUND")
    }

    let isWorkspaceAdmin = false
    if (doc.workspaceId) {
      const workspace = await this.workspaceRepo.findById(doc.workspaceId)
      if (workspace) {
        const role = this.getWorkspaceRole(workspace, userId)
        isWorkspaceAdmin = role === "OWNER" || role === "ADMIN"
      }
    }

    if (doc.ownerId !== userId && !isWorkspaceAdmin && !this.isCollaborator(doc, userId, ["admin"])) {
      throw new ForbiddenError("You do not have permission to delete this document", "DOCUMENT_FORBIDDEN")
    }

    await this.docRepo.delete(documentId)
  }

  private async canWriteDocument(
    doc: DocumentWithCollaborators,
    userId: string
  ): Promise<boolean> {
    if (doc.ownerId === userId || this.isCollaborator(doc, userId, ["write", "admin"])) {
      return true
    }

    if (doc.workspaceId) {
      const workspace = await this.workspaceRepo.findById(doc.workspaceId)
      if (!workspace) return false
      const role = this.getWorkspaceRole(workspace, userId)
      if (role === "OWNER" || role === "ADMIN") return true
      if (role === "MEMBER" && !doc.isPrivate) return true
    }

    return false
  }
}
