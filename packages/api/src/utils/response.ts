import crypto from "node:crypto"
import { Response } from "express"

export interface ApiMetadata {
  requestId: string
  timestamp: string
}

export function createMetadata(): ApiMetadata {
  return {
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  }
}

export function sendSuccess<T>(res: Response, statusCode: number, data: T): void {
  res.status(statusCode).json({
    success: true,
    data,
    metadata: createMetadata(),
  })
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): void {
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
    metadata: createMetadata(),
  })
}
