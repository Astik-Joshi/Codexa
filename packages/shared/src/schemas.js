/**
 * Shared Zod schemas used across all Codexa services.
 * These ensure consistent input validation throughout the platform.
 */
import { z } from "zod";
import crypto from "node:crypto";
// ==========================================
// Authentication Schemas
// ==========================================
export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});
export const registerSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    name: z.string().min(2, "Name must be at least 2 characters").max(50, "Name must be at most 50 characters"),
});
export const refreshTokenSchema = z.object({
    token: z.string().min(1, "Token is required"),
});
// ==========================================
// Document Schemas
// ==========================================
export const createDocumentSchema = z.object({
    title: z.string().min(1, "Title is required").max(200, "Title must be at most 200 characters"),
    description: z.string().optional(),
    isPrivate: z.boolean().default(false),
});
export const updateDocumentSchema = z.object({
    title: z.string().min(1, "Title is required").max(200, "Title must be at most 200 characters").optional(),
    description: z.string().optional(),
    isPrivate: z.boolean().optional(),
});
export const shareDocumentSchema = z.object({
    collaboratorId: z.string().uuid("Invalid collaborator ID"),
    permission: z.enum(["read", "write", "admin"]).default("write"),
});
// ==========================================
// Workspace Schemas
// ==========================================
export const createWorkspaceSchema = z.object({
    name: z.string().min(1, "Workspace name is required").max(100, "Workspace name must be at most 100 characters"),
    description: z.string().optional(),
    isPublic: z.boolean().default(false),
});
export const updateWorkspaceSchema = z.object({
    name: z.string().min(1, "Workspace name is required").max(100, "Workspace name must be at most 100 characters").optional(),
    description: z.string().optional().nullable(),
    isPublic: z.boolean().optional(),
});
export const addWorkspaceMemberSchema = z.object({
    userId: z.string().uuid("Invalid user ID"),
    role: z.enum(["user", "admin", "superadmin"]).default("user"),
});
export const updateWorkspaceMemberSchema = z.object({
    role: z.enum(["user", "admin", "superadmin"]),
});
export const workspaceIdSchema = z.object({
    workspaceId: z.string().uuid("Invalid workspace ID"),
});
export const memberIdSchema = z.object({
    memberId: z.string().uuid("Invalid member ID"),
});
// ==========================================
// Code Execution Schemas
// ==========================================
export const executeCodeSchema = z.object({
    language: z.enum(["javascript", "python", "typescript", "go", "rust"]),
    code: z.string().min(1, "Code is required"),
    documentId: z.string().uuid("Invalid document ID").optional(),
    version: z.string().optional(),
    stdin: z.string().optional(),
    timeout: z.number().int().positive().optional().default(5000),
    memoryLimit: z.number().int().positive().optional().default(256),
});
export const cancelExecutionSchema = z.object({
    executionId: z.string().uuid("Invalid execution ID"),
});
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
});
// Helper to add default metadata to API responses
export const withDefaultMetadata = (data) => {
    return {
        ...data,
        metadata: {
            requestId: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
        },
    };
};
//# sourceMappingURL=schemas.js.map