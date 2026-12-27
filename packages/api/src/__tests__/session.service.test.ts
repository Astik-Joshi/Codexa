import { describe, it, expect, vi, beforeEach } from "vitest"
import { SessionService, RedisLike } from "../services/session.service"

describe("SessionService (Redis Unit)", () => {
  let mockRedis: {
    setex: ReturnType<typeof vi.fn>
    get: ReturnType<typeof vi.fn>
    del: ReturnType<typeof vi.fn>
    sadd: ReturnType<typeof vi.fn>
    smembers: ReturnType<typeof vi.fn>
    expire: ReturnType<typeof vi.fn>
  }
  let service: SessionService

  const userId = "11111111-1111-4111-8111-111111111111"
  const tokenId = "tok-123"
  const sessionId = "sess-123"

  beforeEach(() => {
    mockRedis = {
      setex: vi.fn().mockResolvedValue("OK"),
      get: vi.fn(),
      del: vi.fn().mockResolvedValue(1),
      sadd: vi.fn().mockResolvedValue(1),
      smembers: vi.fn().mockResolvedValue([]),
      expire: vi.fn().mockResolvedValue(1),
    }
    service = new SessionService(mockRedis as unknown as RedisLike)
  })

  it("stores refresh token with TTL and tracks it per user", async () => {
    await service.storeRefreshToken(userId, tokenId, 3600)

    expect(mockRedis.setex).toHaveBeenCalledWith(`refresh:${tokenId}`, 3600, userId)
    expect(mockRedis.sadd).toHaveBeenCalledWith(`user_tokens:${userId}`, tokenId)
  })

  it("verifies valid refresh token and rejects revoked/missing token", async () => {
    mockRedis.get.mockResolvedValueOnce(null).mockResolvedValueOnce(userId)
    expect(await service.verifyRefreshToken(tokenId)).toBe(userId)

    mockRedis.get.mockResolvedValueOnce("1")
    expect(await service.verifyRefreshToken(tokenId)).toBeNull()
  })

  it("revokes a token and reports it as revoked", async () => {
    await service.revokeToken(tokenId, 3600)
    expect(mockRedis.setex).toHaveBeenCalledWith(`revoked:${tokenId}`, 3600, "1")
    expect(mockRedis.del).toHaveBeenCalledWith(`refresh:${tokenId}`)

    mockRedis.get.mockResolvedValueOnce("1")
    expect(await service.isTokenRevoked(tokenId)).toBe(true)
  })

  it("creates, retrieves, and invalidates a session", async () => {
    await service.createSession(sessionId, { userId, email: "a@b.com" }, 3600)
    expect(mockRedis.setex).toHaveBeenCalledWith(
      `session:${sessionId}`,
      3600,
      JSON.stringify({ userId, email: "a@b.com" })
    )

    mockRedis.get.mockResolvedValueOnce(JSON.stringify({ userId, email: "a@b.com" }))
    const session = await service.getSession(sessionId)
    expect(session).toEqual({ userId, email: "a@b.com" })

    await service.invalidateSession(sessionId)
    expect(mockRedis.del).toHaveBeenCalledWith(`session:${sessionId}`)
  })

  it("invalidates all user sessions and tokens", async () => {
    mockRedis.smembers.mockResolvedValueOnce(["t1", "t2"])

    await service.invalidateAllUserTokens(userId, 3600)
    expect(mockRedis.setex).toHaveBeenCalledWith("revoked:t1", 3600, "1")
    expect(mockRedis.setex).toHaveBeenCalledWith("revoked:t2", 3600, "1")
    expect(mockRedis.del).toHaveBeenCalledWith(`user_tokens:${userId}`)
  })
})
