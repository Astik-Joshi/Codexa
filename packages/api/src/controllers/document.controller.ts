import { Response, NextFunction } from "express"
import { AuthenticatedRequest } from "../middleware/auth"
import { DocumentService } from "../services/document.service"
import { sendSuccess } from "../utils/response"

export class DocumentController {
  constructor(private readonly service: DocumentService) {}

  create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workspaceId = req.params.workspaceId || req.body.workspaceId
      const document = await this.service.createDocument(req.user!.id, {
        ...req.body,
        workspaceId,
      })
      sendSuccess(res, 201, { document })
    } catch (err) {
      next(err)
    }
  }

  listByWorkspace = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const documents = await this.service.listWorkspaceDocuments(
        req.params.workspaceId!,
        req.user!.id
      )
      sendSuccess(res, 200, { documents })
    } catch (err) {
      next(err)
    }
  }

  getById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const document = await this.service.getDocument(req.params.documentId!, req.user!.id)
      sendSuccess(res, 200, { document })
    } catch (err) {
      next(err)
    }
  }

  update = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const document = await this.service.updateDocument(
        req.params.documentId!,
        req.user!.id,
        req.body
      )
      sendSuccess(res, 200, { document })
    } catch (err) {
      next(err)
    }
  }

  rename = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const document = await this.service.renameDocument(
        req.params.documentId!,
        req.user!.id,
        req.body.title
      )
      sendSuccess(res, 200, { document })
    } catch (err) {
      next(err)
    }
  }

  remove = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.deleteDocument(req.params.documentId!, req.user!.id)
      sendSuccess(res, 200, { deleted: true })
    } catch (err) {
      next(err)
    }
  }
}
