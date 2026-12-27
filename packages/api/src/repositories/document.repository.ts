import { PrismaClient, Document, DocumentCollaborator } from "@prisma/client"

export type DocumentWithCollaborators = Document & {
  collaborators: DocumentCollaborator[]
}

export interface CreateDocumentInput {
  title: string
  description?: string
  isPrivate: boolean
  ownerId: string
  workspaceId?: string
}

export interface UpdateDocumentInput {
  title?: string
  description?: string | null
  isPrivate?: boolean
}

export class DocumentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateDocumentInput): Promise<DocumentWithCollaborators> {
    return this.prisma.document.create({
      data: {
        title: data.title,
        description: data.description,
        isPrivate: data.isPrivate,
        ownerId: data.ownerId,
        workspaceId: data.workspaceId,
      },
      include: { collaborators: true },
    })
  }

  async findById(id: string): Promise<DocumentWithCollaborators | null> {
    return this.prisma.document.findUnique({
      where: { id },
      include: { collaborators: true },
    })
  }

  async findByWorkspace(workspaceId: string): Promise<DocumentWithCollaborators[]> {
    return this.prisma.document.findMany({
      where: { workspaceId },
      include: { collaborators: true },
      orderBy: { updatedAt: "desc" },
    })
  }

  async update(id: string, data: UpdateDocumentInput): Promise<DocumentWithCollaborators> {
    return this.prisma.document.update({
      where: { id },
      data,
      include: { collaborators: true },
    })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.documentCollaborator.deleteMany({ where: { documentId: id } })
    await this.prisma.document.delete({ where: { id } })
  }
}
