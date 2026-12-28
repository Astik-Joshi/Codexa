import { PrismaClient, Comment } from "@prisma/client"

export type CommentWithReplies = Comment & {
  replies: Comment[]
}

export interface CreateCommentInput {
  content: string
  documentId: string
  userId: string
  parentId?: string
}

export class CommentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findByDocument(documentId: string): Promise<Comment[]> {
    return this.prisma.comment.findMany({
      where: { documentId },
      orderBy: { createdAt: "asc" },
    })
  }

  async findById(id: string): Promise<CommentWithReplies | null> {
    return this.prisma.comment.findUnique({
      where: { id },
      include: { replies: true },
    })
  }

  async create(data: CreateCommentInput): Promise<Comment> {
    return this.prisma.comment.create({
      data: {
        content: data.content,
        documentId: data.documentId,
        userId: data.userId,
        parentId: data.parentId,
      },
    })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.comment.delete({ where: { id } })
  }
}
