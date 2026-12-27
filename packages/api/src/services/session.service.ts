export interface RedisLike {
  setex(key: string, seconds: number, value: string): Promise<unknown>
  get(key: string): Promise<string | null>
  del(...keys: string[]): Promise<number>
  sadd(key: string, ...members: string[]): Promise<number>
  smembers(key: string): Promise<string[]>
  expire(key: string, seconds: number): Promise<number>
}

export interface SessionData {
  userId: string
  email: string
  [key: string]: unknown
}

export class SessionService {
  constructor(private readonly redis: RedisLike) {}

  async storeRefreshToken(
    userId: string,
    tokenId: string,
    ttlSeconds: number
  ): Promise<void> {
    await this.redis.setex(`refresh:${tokenId}`, ttlSeconds, userId)
    await this.redis.sadd(`user_tokens:${userId}`, tokenId)
    await this.redis.expire(`user_tokens:${userId}`, ttlSeconds)
  }

  async verifyRefreshToken(tokenId: string): Promise<string | null> {
    const revoked = await this.isTokenRevoked(tokenId)
    if (revoked) return null
    return this.redis.get(`refresh:${tokenId}`)
  }

  async revokeToken(tokenId: string, ttlSeconds: number): Promise<void> {
    await this.redis.setex(`revoked:${tokenId}`, ttlSeconds, "1")
    await this.redis.del(`refresh:${tokenId}`)
  }

  async isTokenRevoked(tokenId: string): Promise<boolean> {
    const val = await this.redis.get(`revoked:${tokenId}`)
    return val === "1"
  }

  async createSession(
    sessionId: string,
    data: SessionData,
    ttlSeconds: number
  ): Promise<void> {
    await this.redis.setex(`session:${sessionId}`, ttlSeconds, JSON.stringify(data))
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    const raw = await this.redis.get(`session:${sessionId}`)
    if (!raw) return null
    try {
      return JSON.parse(raw) as SessionData
    } catch {
      return null
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    await this.redis.del(`session:${sessionId}`)
  }

  async invalidateAllUserTokens(userId: string, ttlSeconds: number): Promise<void> {
    const tokenIds = await this.redis.smembers(`user_tokens:${userId}`)
    for (const tokenId of tokenIds) {
      await this.revokeToken(tokenId, ttlSeconds)
    }
    await this.redis.del(`user_tokens:${userId}`)
  }
}
