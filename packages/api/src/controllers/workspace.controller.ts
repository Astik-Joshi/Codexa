import { Response, NextFunction } from "express"
import { AuthenticatedRequest } from "../middleware/auth"
import { WorkspaceService } from "../services/workspace.service"
import { sendSuccess } from "../utils/response"

export class WorkspaceController {
  constructor(private readonly service: WorkspaceService) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workspace = await this.service.createWorkspace(req.user!.id, req.body)
      sendSuccess(res, 201, { workspace })
    } catch (err) {
      next(err)
    }
  }

  list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workspaces = await this.service.listWorkspaces(req.user!.id)
      sendSuccess(res, 200, { workspaces })
    } catch (err) {
      next(err)
    }
  }

  getById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workspace = await this.service.getWorkspace(req.params.workspaceId!, req.user!.id)
      sendSuccess(res, 200, { workspace })
    } catch (err) {
      next(err)
    }
  }

  update = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workspace = await this.service.updateWorkspace(
        req.params.workspaceId!,
        req.user!.id,
        req.body
      )
      sendSuccess(res, 200, { workspace })
    } catch (err) {
      next(err)
    }
  }

  remove = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.deleteWorkspace(req.params.workspaceId!, req.user!.id)
      sendSuccess(res, 200, { deleted: true })
    } catch (err) {
      next(err)
    }
  }

  addMember = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const member = await this.service.addMember(
        req.params.workspaceId!,
        req.user!.id,
        req.body
      )
      sendSuccess(res, 201, { member })
    } catch (err) {
      next(err)
    }
  }

  updateMember = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const member = await this.service.updateMemberRole(
        req.params.workspaceId!,
        req.user!.id,
        req.params.memberId!,
        req.body.role
      )
      sendSuccess(res, 200, { member })
    } catch (err) {
      next(err)
    }
  }

  removeMember = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.service.removeMember(
        req.params.workspaceId!,
        req.user!.id,
        req.params.memberId!
      )
      sendSuccess(res, 200, { removed: true })
    } catch (err) {
      next(err)
    }
  }
}
