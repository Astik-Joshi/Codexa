import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { UnauthorizedError } from "../utils/errors"
import { UserRole } from "@codexa/shared/types"

export interface AuthUser {
  id: string
  email: string
  role: UserRole
  tokenId?: string
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser
}

export type TokenRevocationChecker = (tokenId: string) => Promise<boolean>

export function createAuthenticateJwt(isTokenRevoked?: TokenRevocationChecker) {
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret) {
    // Fail fast at middleware construction: a server without a configured
    // secret must never come up, and per-request 401s would mask the cause.
    throw new Error("JWT_SECRET is not configured")
  }

  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authHeader = req.headers.authorization
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        next(new UnauthorizedError("Authentication token is required", "AUTHENTICATION_REQUIRED"))
        return
      }

      const token = authHeader.slice(7).trim()
      if (!token) {
        next(new UnauthorizedError("Authentication token is required", "AUTHENTICATION_REQUIRED"))
        return
      }

      const decoded = jwt.verify(token, jwtSecret) as {
        userId?: string
        id?: string
        email?: string
        role?: UserRole
        tokenId?: string
      }

      const userId = decoded.userId || decoded.id
      if (!userId) {
        next(new UnauthorizedError("Invalid authentication token", "INVALID_TOKEN"))
        return
      }

      if (decoded.tokenId && isTokenRevoked) {
        const revoked = await isTokenRevoked(decoded.tokenId)
        if (revoked) {
          next(new UnauthorizedError("Token has been revoked", "TOKEN_REVOKED"))
          return
        }
      }

      req.user = {
        id: userId,
        email: decoded.email || "",
        role: decoded.role || "user",
        tokenId: decoded.tokenId,
      }
      next()
    } catch {
      next(new UnauthorizedError("Invalid or expired authentication token", "INVALID_TOKEN"))
    }
  }
}
