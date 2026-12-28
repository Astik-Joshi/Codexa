/**
 * Shared Zod schemas used across all Codexa services.
 * These ensure consistent input validation throughout the platform.
 */

import { z } from "zod"
import crypto from "node:crypto"

// ==========================================
// Authentication Schemas
// ==========================================

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters").max(50, "Name must be at most 50 characters"),
})

export const refreshTokenSchema = z.object({
  token: z.string().min(1, "Token is required"),
})

// ==========================================
// Document Schemas
// ==========================================

export const createDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be at most 200 characters"),
  description: z.string().optional(),
  isPrivate: z.boolean().default(false),
  workspaceId: z.string().uuid("Invalid workspace ID").optional(),
})

export const updateDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be at most 200 characters").optional(),
  description: z.string().optional().nullable(),
  isPrivate: z.boolean().optional(),
})

export const renameDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be at most 200 characters"),
})

export const shareDocumentSchema = z.object({
  collaboratorId: z.string().uuid("Invalid collaborator ID"),
  permission: z.enum(["read", "write", "admin"]).default("write"),
})

// ==========================================
// Workspace Schemas
// ==========================================

export const createWorkspaceSchema = z.object({
  name: z.string().min(1, "Workspace name is required").max(100, "Workspace name must be at most 100 characters"),
  description: z.string().optional(),
  isPublic: z.boolean().default(false),
})

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1, "Workspace name is required").max(100, "Workspace name must be at most 100 characters").optional(),
  description: z.string().optional().nullable(),
  isPublic: z.boolean().optional(),
})

export const workspaceRoleSchema = z.enum(["OWNER", "ADMIN", "MEMBER", "VIEWER"])

export const addWorkspaceMemberSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
  role: workspaceRoleSchema.default("MEMBER"),
})

export const updateWorkspaceMemberSchema = z.object({
  role: workspaceRoleSchema,
})

export const workspaceIdSchema = z.object({
  workspaceId: z.string().uuid("Invalid workspace ID"),
})

export const memberIdSchema = z.object({
  memberId: z.string().uuid("Invalid member ID"),
})

// ==========================================
// Code Execution Schemas
// ==========================================

export const EXECUTION_LANGUAGES = ["javascript", "typescript", "python"] as const
export const EXECUTION_CODE_MAX_LENGTH = 100_000
export const EXECUTION_TIMEOUT_MS_MIN = 500
export const EXECUTION_TIMEOUT_MS_MAX = 15_000
export const EXECUTION_MEMORY_MB_MIN = 64
export const EXECUTION_MEMORY_MB_MAX = 512

export const executeCodeSchema = z.object({
  language: z.enum(EXECUTION_LANGUAGES),
  code: z
    .string()
    .min(1, "Code is required")
    .max(EXECUTION_CODE_MAX_LENGTH, `Code must be at most ${EXECUTION_CODE_MAX_LENGTH} characters`),
  documentId: z.string().uuid("Invalid document ID").optional(),
  version: z.string().optional(),
  stdin: z.string().max(10_000, "stdin must be at most 10000 characters").optional(),
  timeoutMs: z
    .number()
    .int()
    .min(EXECUTION_TIMEOUT_MS_MIN)
    .max(EXECUTION_TIMEOUT_MS_MAX)
    .optional()
    .default(5000),
  memoryMb: z
    .number()
    .int()
    .min(EXECUTION_MEMORY_MB_MIN)
    .max(EXECUTION_MEMORY_MB_MAX)
    .optional()
    .default(256),
})

export const cancelExecutionSchema = z.object({
  executionId: z.string().uuid("Invalid execution ID"),
})

// ==========================================
// API Response Schemas
// ==========================================

export const apiResponseSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }).optional(),
  metadata: z.object({
    requestId: z.string().uuid(),
    timestamp: z.string().datetime(),
  }),
})

// Helper to add default metadata to API responses
export const withDefaultMetadata = <T extends Omit<z.infer<typeof apiResponseSchema>, "metadata">>(
  data: T
): z.infer<typeof apiResponseSchema> & { metadata: { requestId: string; timestamp: string } } => {
  return {
    ...data,
    metadata: {
      requestId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    },
  }
}

export type ApiResponse<T> = {
  success: true
  data: T
  error?: never
  metadata?: {
    requestId: string
    timestamp: string
  }
} | {
  success: false
  data?: never
  error: {
    code: string
    message: string
    details?: unknown
  }
  metadata?: {
    requestId: string
    timestamp: string
  }
}

// Infer the types from schemas
export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>
export type ShareDocumentInput = z.infer<typeof shareDocumentSchema>
export type ExecuteCodeInput = z.infer<typeof executeCodeSchema>
export type CancelExecutionInput = z.infer<typeof cancelExecutionSchema>