/**
 * Redis Client for Token Management
 *
 * Provides centralized Redis connection management for:
 * - Refresh token storage with expiration
 * - Token revocation tracking
 * - Session state management
 * - Reuse attack detection
 */

import Redis, { RedisOptions } from "ioredis"

// Environment-based configuration
interface RedisConfig {
  url: string
  maxRetriesPerRequest: number
  retryStrategy: (times: number) => number | void
  reconnectOnError: (err: Error) => boolean | number
  enableOfflineQueue: boolean
  connectTimeout: number
  lazyConnect: boolean
}

const defaultConfig: RedisConfig = {
  url: process.env.REDIS_URL || "redis://localhost:6379",
  maxRetriesPerRequest: 3,
  retryStrategy: (times: number) => {
    if (times > 10) {
      console.error("[Redis] Retry strategy exhausted after 10 attempts")
      return undefined
    }
    const delay = Math.min(times * 50, 2000)
    return delay
  },
  reconnectOnError: (err: Error): boolean => {
    const retryErrorCodes = ["READSCRIPT"]
    if (retryErrorCodes.includes(err.message)) {
      return true
    }
    return false
  },
  enableOfflineQueue: true,
  connectTimeout: 10000,
  lazyConnect: process.env.REDIS_URL ? false : true,
}

/**
 * Redis client singleton for token management
 */
class RedisClient {
  private client: Redis | null = null
  private isInitialized = false

  /**
   * Get the Redis client, initializing if needed
   */
  getClient(): Redis {
    if (!this.client) {
      if (process.env.REDIS_URL) {
        // Use RedisOptions-compatible config
        const redisConfig = {
          url: process.env.REDIS_URL,
          maxRetriesPerRequest: defaultConfig.maxRetriesPerRequest,
          retryStrategy: defaultConfig.retryStrategy,
          reconnectOnError: defaultConfig.reconnectOnError,
          enableOfflineQueue: defaultConfig.enableOfflineQueue,
          connectTimeout: defaultConfig.connectTimeout,
          lazyConnect: defaultConfig.lazyConnect,
        }
        this.client = new Redis(redisConfig as RedisOptions)
      } else {
        this.client = new Redis({
          lazyConnect: true,
        })
      }

      this.client.on("connect", () => {
        console.log("[Redis] Connected successfully")
      })

      this.client.on("ready", () => {
        this.isInitialized = true
        console.log("[Redis] Client ready for operations")
      })

      this.client.on("error", (error: Error) => {
        console.error("[Redis] Connection error:", error.message)
      })

      this.client.on("close", () => {
        console.warn("[Redis] Connection closed")
        this.isInitialized = false
      })

      this.client.on("reconnecting", () => {
        console.log("[Redis] Reconnecting...")
      })

      this.client.on("end", () => {
        console.warn("[Redis] Connection ended")
        this.isInitialized = false
      })
    }

    return this.client
  }

  /**
   * Connect to Redis (called explicitly on startup)
   */
  async connect(): Promise<void> {
    try {
      const client = this.getClient()
      await client.connect()
      this.isInitialized = true
    } catch (error) {
      console.error("[Redis] Failed to connect:", error)
      throw error
    }
  }

  /**
   * Disconnect from Redis (called on shutdown)
   */
  async disconnect(): Promise<void> {
    if (this.client && this.isInitialized) {
      try {
        await this.client.quit()
      } catch (error) {
        console.error("[Redis] Error during disconnect:", error)
      } finally {
        this.client = null
        this.isInitialized = false
      }
    }
  }

  /**
   * Check if Redis is available for operations
   */
  isReady(): boolean {
    return this.isInitialized && this.client !== null
  }

  /**
   * Store a refresh token with user association and expiration
   * @param tokenId Unique identifier for the token (can be the JWT ID or a hash)
   * @param userId The user ID associated with this token
   * @param ttlSeconds Time-to-live in seconds (should match JWT expiresIn - 30 days = 2592000 seconds)
   */
  async storeRefreshToken(
    tokenId: string,
    userId: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (!this.isReady()) {
      console.error("[Redis] Cannot store refresh token - client not ready")
      return false
    }

    try {
      const key = `refresh_token:${userId}:${tokenId}`
      const value = JSON.stringify({
        userId,
        tokenId,
        storedAt: new Date().toISOString(),
        revoked: false,
      })

      await this.client!.set(key, value, "EX", ttlSeconds)
      return true
    } catch (error) {
      console.error("[Redis] Error storing refresh token:", error)
      return false
    }
  }

  /**
   * Store a refresh token only by token ID (for simplicity in auth flows)
   * Generates the key internally using just tokenId
   * @param tokenId Unique identifier for the token
   * @param userId The user ID associated with this token
   * @param ttlSeconds Time-to-live in seconds
   */
  async storeRefreshTokenById(
    tokenId: string,
    userId: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    return this.storeRefreshToken(tokenId, userId, ttlSeconds)
  }

  /**
   * Retrieve a refresh token's metadata by token ID only
   * Searches across all users to find the token
   * @param tokenId The token identifier
   */
  async getRefreshToken(
    tokenId: string,
  ): Promise<{ userId: string; tokenId: string; storedAt: string; revoked: boolean; usedAt?: string } | null> {
    if (!this.isReady()) {
      return null
    }

    try {
      const pattern = `refresh_token:*:${tokenId}`
      const keys = await this.client!.keys(pattern)

      if (keys.length === 0) return null

      // Get the first matching key (should only be one)
      const firstKey = keys[0]
      if (!firstKey) return null

      const value = await this.client!.get(firstKey)
      if (!value) return null

      return JSON.parse(value) as {
        userId: string
        tokenId: string
        storedAt: string
        revoked: boolean
        usedAt?: string
      }
    } catch (error) {
      console.error("[Redis] Error retrieving refresh token:", error)
      return null
    }
  }

  /**
   * Check if a refresh token is revoked
   * @param tokenId The token identifier
   */
  async isTokenRevoked(tokenId: string): Promise<boolean> {
    const tokenData = await this.getRefreshToken(tokenId)
    return tokenData?.revoked ?? true
  }

  /**
   * Revoke a refresh token
   * @param tokenId The token identifier
   */
  async revokeRefreshToken(tokenId: string): Promise<boolean> {
    if (!this.isReady()) {
      return false
    }

    try {
      const tokenData = await this.getRefreshToken(tokenId)

      if (!tokenData) {
        // Token doesn't exist - could be already expired or never existed
        return false
      }

      // Mark as revoked
      const updatedValue = JSON.stringify({
        ...tokenData,
        revoked: true,
        revokedAt: new Date().toISOString(),
      })

      const key = `refresh_token:${tokenData.userId}:${tokenId}`
      await this.client!.set(key, updatedValue, "EX", 3600) // Keep for 1 hour to detect reuse

      return true
    } catch (error) {
      console.error("[Redis] Error revoking refresh token:", error)
      return false
    }
  }

  /**
   * Revoke all refresh tokens for a user (on password change or security event)
   * @param userId The user ID
   */
  async revokeAllRefreshTokens(userId: string): Promise<number> {
    if (!this.isReady()) {
      return 0
    }

    try {
      // Get all keys for this user's tokens
      const pattern = `refresh_token:${userId}:*`
      const keys = await this.client!.keys(pattern)

      if (keys.length === 0) {
        return 0
      }

      // Mark all as revoked
      const pipeline = this.client!.pipeline()

      for (const key of keys) {
        const value = await this.client!.get(key)
        if (value) {
          const tokenData = JSON.parse(value) as {
            userId: string
            tokenId: string
            storedAt: string
            revoked: boolean
          }

          const updatedValue = JSON.stringify({
            ...tokenData,
            revoked: true,
            revokedAt: new Date().toISOString(),
          })

          pipeline.set(key, updatedValue, "EX", 3600)
        }
      }

      await pipeline.exec()
      return keys.length
    } catch (error) {
      console.error("[Redis] Error revoking all refresh tokens:", error)
      return 0
    }
  }

  /**
   * Delete a refresh token (after successful rotation)
   * @param userId The user ID
   * @param tokenId The token identifier to delete
   */
  async deleteRefreshToken(userId: string, tokenId: string): Promise<boolean> {
    if (!this.isReady()) {
      return false
    }

    try {
      const key = `refresh_token:${userId}:${tokenId}`
      const result = await this.client!.del(key)
      return result > 0
    } catch (error) {
      console.error("[Redis] Error deleting refresh token:", error)
      return false
    }
  }

  /**
   * Mark a token as used (for tracking reuse attacks)
   * @param tokenId The token identifier
   */
  async markTokenAsUsed(tokenId: string): Promise<boolean> {
    if (!this.isReady()) {
      return false
    }

    try {
      const tokenData = await this.getRefreshToken(tokenId)

      if (!tokenData) {
        return false
      }

      // Update with usedAt timestamp
      const updatedValue = JSON.stringify({
        ...tokenData,
        usedAt: new Date().toISOString(),
      })

      const key = `refresh_token:${tokenData.userId}:${tokenId}`
      await this.client!.set(key, updatedValue, "EX", 3600) // Keep for 1 hour

      return true
    } catch (error) {
      console.error("[Redis] Error marking token as used:", error)
      return false
    }
  }

  /**
   * Check for token reuse attacks
   * A reuse attack occurs when a revoked/expired token is presented again
   * @param userId The user ID
   * @param tokenId The token identifier
   */
  async detectReuseAttempt(_userId: string, tokenId: string): Promise<boolean> {
    const tokenData = await this.getRefreshToken(tokenId)

    if (!tokenData) {
      // Token doesn't exist in Redis - could be expired or never existed
      return true
    }

    if (tokenData.revoked) {
      // Token was explicitly revoked
      return true
    }

    // Check if token was previously used (detect replay attacks)
    if (tokenData.usedAt) {
      return true
    }

    return false
  }

  /**
   * Get all active sessions for a user
   * Returns session information for display in the sessions endpoint
   * @param userId The user ID
   */
  async getUserSessions(userId: string): Promise<
    Array<{
      tokenId: string
      storedAt: string
      revoked: boolean
      usedAt?: string
      revokedAt?: string
    }>
  > {
    if (!this.isReady()) {
      return []
    }

    try {
      const pattern = `refresh_token:${userId}:*`
      const keys = await this.client!.keys(pattern)

      const sessions = await Promise.all(
        keys.map(async (key) => {
          const value = await this.client!.get(key)
          if (!value) return null

          const tokenData = JSON.parse(value) as {
            userId: string
            tokenId: string
            storedAt: string
            revoked: boolean
            usedAt?: string
            revokedAt?: string
          }

          return {
            tokenId: tokenData.tokenId,
            storedAt: tokenData.storedAt,
            revoked: tokenData.revoked,
            usedAt: tokenData.usedAt,
            revokedAt: tokenData.revokedAt,
          }
        }),
      )

      return sessions.filter((s): s is NonNullable<typeof s> => s !== null)
    } catch (error) {
      console.error("[Redis] Error getting user sessions:", error)
      return []
    }
  }

  /**
   * Get token metadata including usedAt timestamp
   * Used for detecting token reuse attacks
   * @param tokenId The token identifier
   */
  async getTokenMetadata(
    tokenId: string,
  ): Promise<{
    userId: string
    tokenId: string
    storedAt: string
    revoked: boolean
    usedAt?: string
    revokedAt?: string
  } | null> {
    return this.getRefreshToken(tokenId)
  }

  /**
   * Increment a counter for tracking concurrent refresh requests
   * Used to implement token rotation with race condition handling
   */
  async acquireTokenLock(userId: string, tokenId: string, ttlSeconds: number): Promise<boolean> {
    if (!this.isReady()) {
      return true // Allow through if Redis is unavailable
    }

    try {
      const key = `token_lock:${userId}:${tokenId}`
      const result = await this.client!.set(key, "locked", "EX", ttlSeconds, "NX")
      return result === "OK"
    } catch (error) {
      console.error("[Redis] Error acquiring token lock:", error)
      return true // Allow through on error to avoid blocking users
    }
  }

  /**
   * Release a token lock
   */
  async releaseTokenLock(userId: string, tokenId: string): Promise<void> {
    if (!this.isReady()) {
      return
    }

    try {
      const key = `token_lock:${userId}:${tokenId}`
      await this.client!.del(key)
    } catch (error) {
      console.error("[Redis] Error releasing token lock:", error)
    }
  }

  /**
   * Get all active token IDs for a user (for cleanup operations)
   */
  async getUserTokens(userId: string): Promise<string[]> {
    if (!this.isReady()) {
      return []
    }

    try {
      const pattern = `refresh_token:${userId}:*`
      const keys = await this.client!.keys(pattern)

      return keys.map((key) => key.split(":")[2] || "")
    } catch (error) {
      console.error("[Redis] Error getting user tokens:", error)
      return []
    }
  }
}

// Export singleton instance
export const redis = new RedisClient()

// Export for testing
export default redis