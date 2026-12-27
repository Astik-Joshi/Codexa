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
import { sendSuccess } from "./utils/response"

export interface AppDependencies {
  authService?: AuthService
  workspaceService: WorkspaceService
  documentService: DocumentService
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

  app.use(errorHandler)

  return app
}
