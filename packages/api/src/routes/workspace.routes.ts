import { Router, RequestHandler } from "express"
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  addWorkspaceMemberSchema,
  updateWorkspaceMemberSchema,
  workspaceIdSchema,
  memberIdSchema,
} from "@codexa/shared/schemas"
import { WorkspaceController } from "../controllers/workspace.controller"
import { validateBody, validateParams } from "../middleware/validate"

export function createWorkspaceRouter(
  controller: WorkspaceController,
  authenticate: RequestHandler
): Router {
  const router = Router()

  router.use(authenticate)

  router.post("/", validateBody(createWorkspaceSchema), controller.create)
  router.get("/", controller.list)
  router.get("/:workspaceId", validateParams(workspaceIdSchema), controller.getById)
  router.patch(
    "/:workspaceId",
    validateParams(workspaceIdSchema),
    validateBody(updateWorkspaceSchema),
    controller.update
  )
  router.delete("/:workspaceId", validateParams(workspaceIdSchema), controller.remove)

  router.post(
    "/:workspaceId/members",
    validateParams(workspaceIdSchema),
    validateBody(addWorkspaceMemberSchema),
    controller.addMember
  )
  router.patch(
    "/:workspaceId/members/:memberId",
    validateParams(workspaceIdSchema.merge(memberIdSchema)),
    validateBody(updateWorkspaceMemberSchema),
    controller.updateMember
  )
  router.delete(
    "/:workspaceId/members/:memberId",
    validateParams(workspaceIdSchema.merge(memberIdSchema)),
    controller.removeMember
  )

  return router
}
