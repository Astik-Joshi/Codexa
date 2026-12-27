import { PrismaClient, Workspace, WorkspaceMember, WorkspaceRole } from "@prisma/client"

export type WorkspaceWithMembersRecord = Workspace & {
  members: WorkspaceMember[]
}

export interface CreateWorkspaceInput {
  name: string
  description?: string
  isPublic: boolean
  ownerId: string
}

export interface UpdateWorkspaceInput {
  name?: string
  description?: string | null
  isPublic?: boolean
}

export class WorkspaceRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateWorkspaceInput): Promise<WorkspaceWithMembersRecord> {
    return this.prisma.workspace.create({
      data: {
        name: data.name,
        description: data.description,
        isPublic: data.isPublic,
        ownerId: data.ownerId,
        members: {
          create: {
            userId: data.ownerId,
            role: "OWNER",
          },
        },
      },
      include: {
        members: true,
      },
    })
  }

  async findById(id: string): Promise<WorkspaceWithMembersRecord | null> {
    return this.prisma.workspace.findUnique({
      where: { id },
      include: { members: true },
    })
  }

  async findAllForUser(userId: string): Promise<WorkspaceWithMembersRecord[]> {
    return this.prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } },
          { isPublic: true },
        ],
      },
      include: { members: true },
      orderBy: { updatedAt: "desc" },
    })
  }

  async update(id: string, data: UpdateWorkspaceInput): Promise<WorkspaceWithMembersRecord> {
    return this.prisma.workspace.update({
      where: { id },
      data,
      include: { members: true },
    })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.workspaceMember.deleteMany({ where: { workspaceId: id } })
    await this.prisma.workspace.delete({ where: { id } })
  }

  async findMember(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    return this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
    })
  }

  async addMember(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole
  ): Promise<WorkspaceMember> {
    return this.prisma.workspaceMember.create({
      data: {
        workspaceId,
        userId,
        role,
      },
    })
  }

  async updateMemberRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole
  ): Promise<WorkspaceMember> {
    return this.prisma.workspaceMember.update({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
      data: { role },
    })
  }

  async removeMember(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.workspaceMember.delete({
      where: {
        workspaceId_userId: { workspaceId, userId },
      },
    })
  }
}
