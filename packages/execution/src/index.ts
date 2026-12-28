import "dotenv/config"
import express, { Express, Request, Response, NextFunction } from "express"
import helmet from "helmet"
import cors from "cors"
import rateLimit from "express-rate-limit"
import jwt from "jsonwebtoken"
import { executeCodeSchema } from "@codexa/shared/schemas"
import { buildContainerSpec, executeInDocker, ExecutionResult } from "./executor"

const EXECUTION_PORT = Number(process.env.EXECUTION_PORT) || 3003
const EXECUTION_MAX_BODY_BYTES = "1mb"

const AUTH_REQUIRED_MESSAGE =
  "Authentication token is required. Send an 'Authorization: Bearer <token>' header."

interface AuthenticatedExecutionRequest extends Request {
  user?: { userId: string; tokenId?: string }
}

function getJwtSecret(): string | undefined {
  return process.env.JWT_SECRET
}

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error("JWT_SECRET is not configured")
  }
  return secret
}

function isAuthEnforced(): boolean {
  // Enforced by default; REQUIRE_EXECUTION_AUTH=false is an explicit local-
  // development escape hatch. Production always enforces, regardless of env.
  if (process.env.NODE_ENV === "production") {
    return true
  }
  return process.env.REQUIRE_EXECUTION_AUTH !== "false"
}

function createExecutionApp(): Express {
  const app = express()

  app.use(helmet())

  const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000"
  app.use(
    cors({
      origin: corsOrigin,
      credentials: true,
    })
  )

  app.use(express.json({ limit: EXECUTION_MAX_BODY_BYTES }))

  const executeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  })

  app.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" } })
  })

  const authenticate: express.RequestHandler = (req, res, next) => {
    if (!isAuthEnforced()) {
      next()
      return
    }

    const header = req.headers.authorization
    if (!header || !header.startsWith("Bearer ")) {
      res.status(401).json({ success: false, error: { code: "AUTHENTICATION_REQUIRED", message: AUTH_REQUIRED_MESSAGE } })
      return
    }

    const token = header.slice(7).trim()
    if (!token) {
      res.status(401).json({ success: false, error: { code: "AUTHENTICATION_REQUIRED", message: AUTH_REQUIRED_MESSAGE } })
      return
    }

    try {
      const decoded = jwt.verify(token, requireJwtSecret()) as {
        userId?: string
        id?: string
        tokenId?: string
      }
      const userId = decoded.userId || decoded.id
      if (!userId) {
        res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid authentication token" } })
        return
      }
      ;(req as AuthenticatedExecutionRequest).user = { userId, tokenId: decoded.tokenId }
      next()
    } catch {
      res.status(401).json({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid or expired authentication token" } })
    }
  }

  app.post("/execute", executeLimiter, authenticate, (req: Request, res: Response, next: NextFunction) => {
    void (async () => {
      const parsed = executeCodeSchema.safeParse(req.body)
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid execution request",
            details: parsed.error.flatten(),
          },
        })
        return
      }

      const input = parsed.data
      const job = {
        language: input.language,
        code: input.code,
        stdin: input.stdin,
        timeoutMs: input.timeoutMs,
        memoryMb: input.memoryMb,
      }

      // Validate against the executor's own spec builder so the HTTP layer
      // and the Docker layer cannot drift apart on supported languages.
      buildContainerSpec(job)

      try {
        const result: ExecutionResult = await executeInDocker(job)
        res.json({ success: true, data: result })
      } catch {
        res.status(500).json({
          success: false,
          error: { code: "EXECUTION_FAILED", message: "Code execution failed" },
        })
      }
    })().catch(next)
  })

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Not found" } })
  })

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[Execution] Unhandled error:", err)
    res.status(500).json({
      success: false,
      error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred" },
    })
  })

  return app
}

export const app = createExecutionApp()

if (process.env.NODE_ENV !== "test") {
  // Fail fast at boot when auth is required but no signing secret exists.
  if (isAuthEnforced() && !getJwtSecret()) {
    console.error(
      "[Execution] JWT_SECRET is not configured. Set it or set REQUIRE_EXECUTION_AUTH=false for local development."
    )
    process.exit(1)
  }

  app.listen(EXECUTION_PORT, () => {
    console.log(`[Execution] Docker execution service listening on port ${EXECUTION_PORT}`)
  })
}
