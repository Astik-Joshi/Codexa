import express, { Express } from "express"
import helmet from "helmet"
import cors from "cors"
import rateLimit from "express-rate-limit"
import { createAuthenticateJwt, TokenRevocationChecker } from "./middleware/auth"
import { errorHandler } from "./utils/errors"
import { WorkspaceService } from "./services/workspace.service"
import { WorkspaceController } from "./controllers/workspace.controller"
import { createWorkspaceRouter } from "./routes/workspace.routes"
import { DocumentService } from "./services/document.service"
import { DocumentController } from "./controllers/document.controller"
import { AuthService } from "./services/auth.service"
import { AuthController } from "./controllers/auth.controller"
import { createAuthRouter } from "./routes/auth.routes"
import {
  createDocumentRouter,
  createWorkspaceDocumentRouter,
} from "./routes/document.routes"
import { CommentService } from "./services/comment.service"
import { CommentController } from "./controllers/comment.controller"
import { createCommentRouter } from "./routes/comment.routes"
import { sendSuccess } from "./utils/response"

export interface AppDependencies {
  authService?: AuthService
  workspaceService: WorkspaceService
  documentService: DocumentService
  commentService?: CommentService
  isTokenRevoked?: TokenRevocationChecker
}

export function createApp(deps: AppDependencies): Express {
  const app = express()

  app.use(helmet())
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || "http://localhost:3000",
      credentials: true,
    })
  )
  app.use(express.json({ limit: "10mb" }))
  app.use(express.urlencoded({ extended: true, limit: "10mb" }))

  // Global limiter: a coarse ceiling over every route. The stricter auth
  // limiter below stacks on top of it for credential endpoints.
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
  app.use(globalLimiter)

  const authenticate = createAuthenticateJwt(deps.isTokenRevoked)

  app.get("/health", (_req, res) => {
    sendSuccess(res, 200, { status: "ok" })
  })

  if (deps.authService) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
    })
    const authController = new AuthController(deps.authService)
    app.use("/api/auth", authLimiter, createAuthRouter(authController, authenticate))
  }

  const workspaceController = new WorkspaceController(deps.workspaceService)
  const documentController = new DocumentController(deps.documentService)

  app.use("/api/workspaces", createWorkspaceRouter(workspaceController, authenticate))
  app.use(
    "/api/workspaces/:workspaceId/documents",
    createWorkspaceDocumentRouter(documentController, authenticate)
  )
  app.use("/api/documents", createDocumentRouter(documentController, authenticate))

  if (deps.commentService) {
    const commentController = new CommentController(deps.commentService)
    app.use("/api/documents", createCommentRouter(commentController, authenticate))
  }

  app.use(errorHandler)

  return app
}
