import express, { Express } from "express"
import { buildContainerSpec, executeInDocker, SupportedLanguage } from "./executor"

export const app: Express = express()
app.use(express.json({ limit: "1mb" }))

app.use((_req, res, next) => {
  res.header("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*")
  res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
  res.header("Access-Control-Allow-Headers", "Content-Type,Authorization")
  if (_req.method === "OPTIONS") {
    res.sendStatus(204)
    return
  }
  next()
})

app.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } })
})

app.post("/execute", async (req, res) => {
  try {
    const { language, code, timeoutMs, memoryMb } = req.body as {
      language: SupportedLanguage
      code: string
      timeoutMs?: number
      memoryMb?: number
    }
    if (!code || typeof code !== "string") {
      res.status(400).json({
        success: false,
        error: { code: "INVALID_CODE", message: "Code must be a non-empty string" },
      })
      return
    }
    buildContainerSpec({ language, code, timeoutMs, memoryMb })
    const result = await executeInDocker({ language, code, timeoutMs, memoryMb })
    res.status(200).json({
      success: true,
      data: result,
    })
  } catch (err) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_EXECUTION_REQUEST",
        message: err instanceof Error ? err.message : "Invalid request",
      },
    })
  }
})

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.EXECUTION_PORT) || 3003
  const server = app.listen(port, () => {
    console.log(`[Execution] Codexa execution service listening on port ${port}`)
  })
  const shutdown = () => server.close(() => process.exit(0))
  process.on("SIGTERM", shutdown)
  process.on("SIGINT", shutdown)
}
