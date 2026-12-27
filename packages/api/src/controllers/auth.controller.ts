import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import { AuthenticatedRequest } from "../middleware/auth"
import { AuthService } from "../services/auth.service"
import { sendSuccess } from "../utils/response"

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.service.register(req.body)
      sendSuccess(res, 201, result)
    } catch (err) {
      next(err)
    }
  }

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.service.login(req.body)
      sendSuccess(res, 200, result)
    } catch (err) {
      next(err)
    }
  }

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tokens = await this.service.refresh(req.body.token)
      sendSuccess(res, 200, tokens)
    } catch (err) {
      next(err)
    }
  }

  logout = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      let refreshTokenId: string | undefined
      if (req.body?.refreshToken) {
        const decoded = jwt.decode(req.body.refreshToken) as { tokenId?: string } | null
        refreshTokenId = decoded?.tokenId
      }
      await this.service.logout(req.user?.tokenId, refreshTokenId)
      sendSuccess(res, 200, { loggedOut: true })
    } catch (err) {
      next(err)
    }
  }

  me = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.getCurrentUser(req.user!.id)
      sendSuccess(res, 200, { user })
    } catch (err) {
      next(err)
    }
  }
}
