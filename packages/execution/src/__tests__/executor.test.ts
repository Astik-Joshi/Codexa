import { describe, it, expect } from "vitest"
import { buildContainerSpec, executeInDocker } from "../executor"

describe("DockerExecutor (Security & Resource Limits)", () => {
  it("builds isolated container spec with network disabled, readonly rootfs, and non-root user", () => {
    const spec = buildContainerSpec({
      language: "python",
      code: "print('hello')",
      memoryMb: 256,
    })

    expect(spec.image).toBe("python:3.12-alpine")
    expect(spec.networkDisabled).toBe(true)
    expect(spec.readonlyRootfs).toBe(true)
    expect(spec.user).toBe("nobody")
    expect(spec.pidsLimit).toBe(64)
    expect(spec.memoryBytes).toBe(256 * 1024 * 1024)
  })

  it("clamps memory limits between 64MB and 512MB", () => {
    const tooHigh = buildContainerSpec({
      language: "javascript",
      code: "console.log(1)",
      memoryMb: 4096,
    })
    expect(tooHigh.memoryBytes).toBe(512 * 1024 * 1024)
  })

  it("rejects unsupported languages", () => {
    expect(() =>
      buildContainerSpec({
        language: "ruby" as never,
        code: "puts 1",
      })
    ).toThrow("Unsupported language")
  })

  it("executes JavaScript in an isolated Docker container and captures stdout", async () => {
    const result = await executeInDocker({
      language: "javascript",
      code: "console.log('docker_js_ok', process.getuid())",
      timeoutMs: 5000,
    })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain("docker_js_ok 65534")
    expect(result.timedOut).toBe(false)
  }, 15000)

  it("captures syntax/runtime errors with non-zero exit code", async () => {
    const result = await executeInDocker({
      language: "javascript",
      code: "throw new Error('boom')",
      timeoutMs: 5000,
    })
    expect(result.exitCode).not.toBe(0)
    expect(result.stderr).toContain("boom")
  }, 15000)
})
