import crypto from "node:crypto"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { PrismaClient } from "@prisma/client"
import { SessionService } from "./session.service"
import { ConflictError, NotFoundError, UnauthorizedError } from "../utils/errors"

const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60 // 30 days
const ACCESS_TTL_SECONDS = 15 * 60 // 15 minutes
const DEFAULT_BCRYPT_SALT_ROUNDS = 12
const MIN_SALT_ROUNDS = 10
const MAX_SALT_ROUNDS = 15

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly sessionService: SessionService
  ) {}

  private getAccessSecret(): string {
    const secret = process.env.JWT_SECRET
    if (!secret) {
      throw new Error("JWT_SECRET is not configured")
    }
    return secret
  }

  private getRefreshSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    if (!secret) {
      throw new Error("JWT_REFRESH_SECRET (or JWT_SECRET) is not configured")
    }
    return secret
  }

  private getSaltRounds(): number {
    const parsed = Number(process.env.BCRYPT_SALT_ROUNDS)
    if (!Number.isInteger(parsed)) {
      return DEFAULT_BCRYPT_SALT_ROUNDS
    }
    if (parsed < MIN_SALT_ROUNDS || parsed > MAX_SALT_ROUNDS) {
      return DEFAULT_BCRYPT_SALT_ROUNDS
    }
    return parsed
  }

  private async issueTokens(user: {
    id: string
    email: string
    role: string
  }): Promise<AuthTokens> {
    const accessTokenId = crypto.randomUUID()
    const refreshTokenId = crypto.randomUUID()

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role, tokenId: accessTokenId },
      this.getAccessSecret(),
      { expiresIn: ACCESS_TTL_SECONDS }
    )

    const refreshToken = jwt.sign(
      { userId: user.id, tokenId: refreshTokenId },
      this.getRefreshSecret(),
      { expiresIn: REFRESH_TTL_SECONDS }
    )

    await this.sessionService.storeRefreshToken(user.id, refreshTokenId, REFRESH_TTL_SECONDS)

    return { accessToken, refreshToken }
  }

  async register(input: { email: string; password: string; name: string }) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } })
    if (existing) {
      throw new ConflictError("Email is already registered", "EMAIL_EXISTS")
    }

    const passwordHash = await bcrypt.hash(input.password, this.getSaltRounds())
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        password: passwordHash,
        role: "user",
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    const tokens = await this.issueTokens(user)
    return { user, ...tokens }
  }

  async login(input: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } })
    if (!user || !user.password) {
      throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS")
    }

    const valid = await bcrypt.compare(input.password, user.password)
    if (!valid) {
      throw new UnauthorizedError("Invalid email or password", "INVALID_CREDENTIALS")
    }

    const tokens = await this.issueTokens(user)
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      ...tokens,
    }
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let decoded: { userId?: string; tokenId?: string }
    try {
      decoded = jwt.verify(refreshToken, this.getRefreshSecret()) as {
        userId?: string
        tokenId?: string
      }
    } catch {
      throw new UnauthorizedError("Invalid or expired refresh token", "INVALID_REFRESH_TOKEN")
    }

    if (!decoded.userId || !decoded.tokenId) {
      throw new UnauthorizedError("Invalid refresh token payload", "INVALID_REFRESH_TOKEN")
    }

    const storedUserId = await this.sessionService.verifyRefreshToken(decoded.tokenId)
    if (!storedUserId || storedUserId !== decoded.userId) {
      throw new UnauthorizedError("Refresh token has been revoked or expired", "TOKEN_REVOKED")
    }

    await this.sessionService.revokeToken(decoded.tokenId, REFRESH_TTL_SECONDS)

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true },
    })
    if (!user) {
      throw new UnauthorizedError("User not found", "USER_NOT_FOUND")
    }

    return this.issueTokens(user)
  }

  async logout(accessTokenId?: string, refreshTokenId?: string): Promise<void> {
    if (accessTokenId) {
      await this.sessionService.revokeToken(accessTokenId, ACCESS_TTL_SECONDS)
    }
    if (refreshTokenId) {
      await this.sessionService.revokeToken(refreshTokenId, REFRESH_TTL_SECONDS)
    }
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })
    if (!user) {
      throw new NotFoundError("User not found", "USER_NOT_FOUND")
    }
    return user
  }
}
