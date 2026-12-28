import { Router, RequestHandler } from "express"
import { z } from "zod"
import { CommentController } from "../controllers/comment.controller"
import { validateBody, validateParams } from "../middleware/validate"

const documentIdSchema = z.object({
  documentId: z.string().uuid("Invalid document ID"),
})

const commentIdSchema = z.object({
  documentId: z.string().uuid("Invalid document ID"),
  commentId: z.string().uuid("Invalid comment ID"),
})

const createCommentSchema = z.object({
  content: z
    .string()
    .min(1, "Comment content is required")
    .max(5000, "Comment is too long"),
  parentId: z.string().uuid("Invalid parent comment ID").optional(),
})

export function createCommentRouter(
  controller: CommentController,
  authenticate: RequestHandler
): Router {
  const router = Router()

  router.use(authenticate)

  router.get(
    "/:documentId/comments",
    validateParams(documentIdSchema),
    controller.list
  )
  router.post(
    "/:documentId/comments",
    validateParams(documentIdSchema),
    validateBody(createCommentSchema),
    controller.create
  )
  router.delete(
    "/:documentId/comments/:commentId",
    validateParams(commentIdSchema),
    controller.remove
  )

  return router
}
