import { describe, it, expect, vi, beforeEach } from "vitest"
import bcrypt from "bcryptjs"
import { AuthService } from "../services/auth.service"
import { SessionService } from "../services/session.service"
import { ConflictError, UnauthorizedError } from "../utils/errors"

describe("AuthService (Unit)", () => {
  let mockPrisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>
      create: ReturnType<typeof vi.fn>
    }
  }
  let mockSessionService: {
    storeRefreshToken: ReturnType<typeof vi.fn>
    verifyRefreshToken: ReturnType<typeof vi.fn>
    revokeToken: ReturnType<typeof vi.fn>
    invalidateAllUserTokens: ReturnType<typeof vi.fn>
  }
  let authService: AuthService

  const userId = "11111111-1111-4111-8111-111111111111"

  beforeEach(() => {
    process.env.JWT_SECRET = "test-access-secret"
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret"

    mockPrisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    }
    mockSessionService = {
      storeRefreshToken: vi.fn().mockResolvedValue(undefined),
      verifyRefreshToken: vi.fn(),
      revokeToken: vi.fn().mockResolvedValue(undefined),
      invalidateAllUserTokens: vi.fn().mockResolvedValue(undefined),
    }

    authService = new AuthService(
      mockPrisma as never,
      mockSessionService as unknown as SessionService
    )
  })

  it("registers a new user, hashes password, and returns tokens", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null)
    mockPrisma.user.create.mockResolvedValue({
      id: userId,
      email: "dev@codexa.dev",
      name: "Dev User",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const result = await authService.register({
      email: "dev@codexa.dev",
      password: "StrongPassword123!",
      name: "Dev User",
    })

    expect(result.user.email).toBe("dev@codexa.dev")
    expect((result.user as Record<string, unknown>).password).toBeUndefined()
    expect(result.accessToken).toBeTruthy()
    expect(result.refreshToken).toBeTruthy()
    expect(mockSessionService.storeRefreshToken).toHaveBeenCalled()
  })

  it("rejects duplicate email registration with ConflictError", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: userId, email: "dev@codexa.dev" })

    await expect(
      authService.register({
        email: "dev@codexa.dev",
        password: "StrongPassword123!",
        name: "Dev User",
      })
    ).rejects.toThrow(ConflictError)
  })

  it("logs in a valid user and returns access + refresh tokens", async () => {
    const hash = await bcrypt.hash("StrongPassword123!", 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: userId,
      email: "dev@codexa.dev",
      name: "Dev User",
      password: hash,
      role: "user",
    })

    const result = await authService.login({
      email: "dev@codexa.dev",
      password: "StrongPassword123!",
    })

    expect(result.accessToken).toBeTruthy()
    expect(result.refreshToken).toBeTruthy()
    expect(mockSessionService.storeRefreshToken).toHaveBeenCalled()
  })

  it("rejects invalid password with UnauthorizedError", async () => {
    const hash = await bcrypt.hash("StrongPassword123!", 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: userId,
      email: "dev@codexa.dev",
      password: hash,
      role: "user",
    })

    await expect(
      authService.login({ email: "dev@codexa.dev", password: "WrongPassword" })
    ).rejects.toThrow(UnauthorizedError)
  })

  it("rotates refresh token and revokes old token", async () => {
    const hash = await bcrypt.hash("StrongPassword123!", 10)
    mockPrisma.user.findUnique.mockResolvedValue({
      id: userId,
      email: "dev@codexa.dev",
      name: "Dev User",
      password: hash,
      role: "user",
    })

    const loginRes = await authService.login({
      email: "dev@codexa.dev",
      password: "StrongPassword123!",
    })

    mockSessionService.verifyRefreshToken.mockResolvedValue(userId)

    const refreshed = await authService.refresh(loginRes.refreshToken)
    expect(refreshed.accessToken).toBeTruthy()
    expect(refreshed.refreshToken).toBeTruthy()
    expect(mockSessionService.revokeToken).toHaveBeenCalled()
    expect(mockSessionService.storeRefreshToken).toHaveBeenCalledTimes(2)
  })

  it("logs out and revokes access/refresh tokens", async () => {
    await authService.logout("tok-access-1", "tok-refresh-1")
    expect(mockSessionService.revokeToken).toHaveBeenCalledTimes(2)
  })
})
