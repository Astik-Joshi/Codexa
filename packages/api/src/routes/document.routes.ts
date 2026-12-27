import { Router, RequestHandler } from "express"
import { z } from "zod"
import {
  createDocumentSchema,
  updateDocumentSchema,
  renameDocumentSchema,
  workspaceIdSchema,
} from "@codexa/shared/schemas"
import { DocumentController } from "../controllers/document.controller"
import { validateBody, validateParams } from "../middleware/validate"

const documentIdSchema = z.object({
  documentId: z.string().uuid("Invalid document ID"),
})

export function createDocumentRouter(
  controller: DocumentController,
  authenticate: RequestHandler
): Router {
  const router = Router()

  router.use(authenticate)

  router.post("/", validateBody(createDocumentSchema), controller.create)
  router.get("/:documentId", validateParams(documentIdSchema), controller.getById)
  router.patch(
    "/:documentId",
    validateParams(documentIdSchema),
    validateBody(updateDocumentSchema),
    controller.update
  )
  router.patch(
    "/:documentId/rename",
    validateParams(documentIdSchema),
    validateBody(renameDocumentSchema),
    controller.rename
  )
  router.delete("/:documentId", validateParams(documentIdSchema), controller.remove)

  return router
}

export function createWorkspaceDocumentRouter(
  controller: DocumentController,
  authenticate: RequestHandler
): Router {
  const router = Router({ mergeParams: true })

  router.use(authenticate)

  router.post(
    "/",
    validateParams(workspaceIdSchema),
    validateBody(createDocumentSchema),
    controller.create
  )
  router.get("/", validateParams(workspaceIdSchema), controller.listByWorkspace)

  return router
}
