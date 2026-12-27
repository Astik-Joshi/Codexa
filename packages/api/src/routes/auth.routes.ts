import { Router, RequestHandler } from "express"
import { loginSchema, registerSchema, refreshTokenSchema } from "@codexa/shared/schemas"
import { AuthController } from "../controllers/auth.controller"
import { validateBody } from "../middleware/validate"

export function createAuthRouter(
  controller: AuthController,
  authenticate: RequestHandler
): Router {
  const router = Router()

  router.post("/register", validateBody(registerSchema), controller.register)
  router.post("/login", validateBody(loginSchema), controller.login)
  router.post("/refresh", validateBody(refreshTokenSchema), controller.refresh)
  router.post("/logout", authenticate, controller.logout)
  router.get("/me", authenticate, controller.me)

  return router
}
