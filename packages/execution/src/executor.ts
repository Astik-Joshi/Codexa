import { spawn } from "node:child_process"

export type SupportedLanguage = "javascript" | "typescript" | "python"

export interface ExecutionJob {
  language: SupportedLanguage
  code: string
  stdin?: string
  timeoutMs?: number
  memoryMb?: number
}

export interface ExecutionResult {
  stdout: string
  stderr: string
  exitCode: number
  durationMs: number
  timedOut: boolean
}

export interface DockerContainerSpec {
  image: string
  cmd: string[]
  memoryBytes: number
  nanoCpus: number
  pidsLimit: number
  networkDisabled: boolean
  readonlyRootfs: boolean
  user: string
}

const LANGUAGE_IMAGES: Record<SupportedLanguage, string> = {
  javascript: "node:20-alpine",
  typescript: "node:20-alpine",
  python: "python:3.12-alpine",
}

export function buildContainerSpec(job: ExecutionJob): DockerContainerSpec {
  const image = LANGUAGE_IMAGES[job.language]
  if (!image) {
    throw new Error(`Unsupported language: ${job.language}`)
  }

  const memoryMb = Math.min(Math.max(job.memoryMb ?? 256, 64), 512)
  const cmd =
    job.language === "python"
      ? ["python3", "-c", job.code]
      : ["node", "-e", job.code]

  return {
    image,
    cmd,
    memoryBytes: memoryMb * 1024 * 1024,
    nanoCpus: 500_000_000, // 0.5 CPU
    pidsLimit: 64,
    networkDisabled: true,
    readonlyRootfs: true,
    user: "nobody",
  }
}

export function executeInDocker(job: ExecutionJob): Promise<ExecutionResult> {
  const spec = buildContainerSpec(job)
  const timeoutMs = Math.min(Math.max(job.timeoutMs ?? 5000, 500), 15000)
  const memoryMb = Math.round(spec.memoryBytes / (1024 * 1024))
  const containerName = `codexa-exec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const args = [
    "run",
    "--rm",
    "--name",
    containerName,
    "--network=none",
    "--read-only",
    "--user",
    spec.user,
    `--memory=${memoryMb}m`,
    "--cpus=0.5",
    `--pids-limit=${spec.pidsLimit}`,
    spec.image,
    ...spec.cmd,
  ]

  return new Promise((resolve) => {
    const start = Date.now()
    const child = spawn("docker", args, { stdio: ["ignore", "pipe", "pipe"] })

    let stdout = ""
    let stderr = ""
    let timedOut = false
    let settled = false

    const timer = setTimeout(() => {
      timedOut = true
      child.kill("SIGKILL")
      spawn("docker", ["rm", "-f", containerName], { stdio: "ignore" })
    }, timeoutMs)

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < 64 * 1024) stdout += chunk.toString("utf8")
    })

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 64 * 1024) stderr += chunk.toString("utf8")
    })

    child.on("error", (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({
        stdout,
        stderr: err.message,
        exitCode: 1,
        durationMs: Date.now() - start,
        timedOut,
      })
    })

    child.on("close", (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({
        stdout,
        stderr,
        exitCode: code ?? (timedOut ? 137 : 1),
        durationMs: Date.now() - start,
        timedOut,
      })
    })
  })
}
