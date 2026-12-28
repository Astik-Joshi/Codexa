import "dotenv/config"
import { PrismaClient } from "@prisma/client"
import { redis } from "./lib/redis"
import { validateEnvOrExit } from "./lib/env"
import { createApp } from "./app"
import { SessionService } from "./services/session.service"
import { AuthService } from "./services/auth.service"
import { WorkspaceRepository } from "./repositories/workspace.repository"
import { WorkspaceService } from "./services/workspace.service"
import { DocumentRepository } from "./repositories/document.repository"
import { DocumentService } from "./services/document.service"
import { CommentRepository } from "./repositories/comment.repository"
import { CommentService } from "./services/comment.service"

validateEnvOrExit()

const prisma = new PrismaClient()
const sessionService = new SessionService(redis.getClient())
const authService = new AuthService(prisma, sessionService)
const workspaceRepo = new WorkspaceRepository(prisma)
const workspaceService = new WorkspaceService(workspaceRepo)
const documentRepo = new DocumentRepository(prisma)
const documentService = new DocumentService(documentRepo, workspaceRepo)
const commentRepo = new CommentRepository(prisma)
const commentService = new CommentService(commentRepo, documentService, documentRepo)

export const app = createApp({
  authService,
  workspaceService,
  documentService,
  commentService,
  isTokenRevoked: (tokenId) => sessionService.isTokenRevoked(tokenId),
})

const PORT = Number(process.env.PORT) || 3001

if (process.env.NODE_ENV !== "test") {
  const server = app.listen(PORT, () => {
    console.log(`[API] Codexa REST API listening on port ${PORT}`)
  })

  const shutdown = async () => {
    console.log("[API] Shutting down gracefully...")
    server.close(async () => {
      await prisma.$disconnect()
      process.exit(0)
    })
  }

  process.on("SIGTERM", shutdown)
  process.on("SIGINT", shutdown)
}
