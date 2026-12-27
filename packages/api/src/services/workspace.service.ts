import { WorkspaceMember, WorkspaceRole } from "@prisma/client"
import {
  WorkspaceRepository,
  WorkspaceWithMembersRecord,
  UpdateWorkspaceInput,
} from "../repositories/workspace.repository"
import { ConflictError, ForbiddenError, NotFoundError } from "../utils/errors"

export class WorkspaceService {
  constructor(private readonly repo: WorkspaceRepository) {}

  private getMemberRole(
    workspace: WorkspaceWithMembersRecord,
    userId: string
  ): WorkspaceRole | null {
    if (workspace.ownerId === userId) {
      return "OWNER"
    }
    const member = workspace.members.find((m) => m.userId === userId)
    return member ? member.role : null
  }

  async createWorkspace(
    ownerId: string,
    input: { name: string; description?: string; isPublic?: boolean }
  ): Promise<WorkspaceWithMembersRecord> {
    return this.repo.create({
      name: input.name,
      description: input.description,
      isPublic: input.isPublic ?? false,
      ownerId,
    })
  }

  async listWorkspaces(userId: string): Promise<WorkspaceWithMembersRecord[]> {
    return this.repo.findAllForUser(userId)
  }

  async getWorkspace(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceWithMembersRecord> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const role = this.getMemberRole(workspace, userId)
    if (!role && !workspace.isPublic) {
      throw new ForbiddenError("You do not have access to this workspace", "WORKSPACE_FORBIDDEN")
    }

    return workspace
  }

  async updateWorkspace(
    workspaceId: string,
    userId: string,
    input: UpdateWorkspaceInput
  ): Promise<WorkspaceWithMembersRecord> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const role = this.getMemberRole(workspace, userId)
    if (role !== "OWNER" && role !== "ADMIN") {
      throw new ForbiddenError("Only workspace owners or admins can update workspace", "WORKSPACE_FORBIDDEN")
    }

    return this.repo.update(workspaceId, input)
  }

  async deleteWorkspace(workspaceId: string, userId: string): Promise<void> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const role = this.getMemberRole(workspace, userId)
    if (role !== "OWNER") {
      throw new ForbiddenError("Only workspace owner can delete workspace", "WORKSPACE_FORBIDDEN")
    }

    await this.repo.delete(workspaceId)
  }

  async addMember(
    workspaceId: string,
    actorId: string,
    input: { userId: string; role: WorkspaceRole }
  ): Promise<WorkspaceMember> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const actorRole = this.getMemberRole(workspace, actorId)
    if (actorRole !== "OWNER" && actorRole !== "ADMIN") {
      throw new ForbiddenError("Only owners or admins can add members", "WORKSPACE_FORBIDDEN")
    }

    if (input.role === "OWNER" && actorRole !== "OWNER") {
      throw new ForbiddenError("Only workspace owner can assign OWNER role", "WORKSPACE_FORBIDDEN")
    }

    const existing = await this.repo.findMember(workspaceId, input.userId)
    if (existing) {
      throw new ConflictError("User is already a member of this workspace", "DUPLICATE_MEMBER")
    }

    return this.repo.addMember(workspaceId, input.userId, input.role)
  }

  async updateMemberRole(
    workspaceId: string,
    actorId: string,
    targetUserId: string,
    role: WorkspaceRole
  ): Promise<WorkspaceMember> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    const actorRole = this.getMemberRole(workspace, actorId)
    if (actorRole !== "OWNER" && actorRole !== "ADMIN") {
      throw new ForbiddenError("Only owners or admins can update member roles", "WORKSPACE_FORBIDDEN")
    }

    if (targetUserId === workspace.ownerId && actorRole !== "OWNER") {
      throw new ForbiddenError("Cannot change workspace owner role", "WORKSPACE_FORBIDDEN")
    }

    if (role === "OWNER" && actorRole !== "OWNER") {
      throw new ForbiddenError("Only workspace owner can assign OWNER role", "WORKSPACE_FORBIDDEN")
    }

    const existing = await this.repo.findMember(workspaceId, targetUserId)
    if (!existing) {
      throw new NotFoundError("Workspace member not found", "MEMBER_NOT_FOUND")
    }

    return this.repo.updateMemberRole(workspaceId, targetUserId, role)
  }

  async removeMember(
    workspaceId: string,
    actorId: string,
    targetUserId: string
  ): Promise<void> {
    const workspace = await this.repo.findById(workspaceId)
    if (!workspace) {
      throw new NotFoundError("Workspace not found", "WORKSPACE_NOT_FOUND")
    }

    if (targetUserId === workspace.ownerId) {
      throw new ForbiddenError("Cannot remove the workspace owner", "WORKSPACE_FORBIDDEN")
    }

    const actorRole = this.getMemberRole(workspace, actorId)
    if (actorRole !== "OWNER" && actorRole !== "ADMIN" && actorId !== targetUserId) {
      throw new ForbiddenError("Insufficient permissions to remove member", "WORKSPACE_FORBIDDEN")
    }

    const existing = await this.repo.findMember(workspaceId, targetUserId)
    if (!existing) {
      throw new NotFoundError("Workspace member not found", "MEMBER_NOT_FOUND")
    }

    await this.repo.removeMember(workspaceId, targetUserId)
  }
}
