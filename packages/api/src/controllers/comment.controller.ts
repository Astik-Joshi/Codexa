import { Response, NextFunction } from "express"
import { AuthenticatedRequest } from "../middleware/auth"
import { CommentService } from "../services/comment.service"
import { sendSuccess } from "../utils/response"

export class CommentController {
  constructor(private readonly service: CommentService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const comments = await this.service.listComments(
        req.params.documentId!,
        req.user!.id
      )
      sendSuccess(res, 200, { comments })
    } catch (err) {
      next(err)
    }
  }

  create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // userId is derived from the authenticated user — never trust the body.
      const comment = await this.service.createComment(req.user!.id, {
        content: req.body.content,
        documentId: req.params.documentId!,
        parentId: req.body.parentId,
      })
      sendSuccess(res, 201, { comment })
    } catch (err) {
      next(err)
    }
  }

  remove = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.service.deleteComment(req.params.commentId!, req.user!.id)
      sendSuccess(res, 200, { deleted: true })
    } catch (err) {
      next(err)
    }
  }
}
