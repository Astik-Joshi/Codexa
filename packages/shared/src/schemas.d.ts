/**
 * Shared Zod schemas used across all Codexa services.
 * These ensure consistent input validation throughout the platform.
 */
import { z } from "zod";
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const registerSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    name: string;
}, {
    email: string;
    password: string;
    name: string;
}>;
export declare const refreshTokenSchema: z.ZodObject<{
    token: z.ZodString;
}, "strip", z.ZodTypeAny, {
    token: string;
}, {
    token: string;
}>;
export declare const createDocumentSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    isPrivate: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title: string;
    isPrivate: boolean;
    description?: string | undefined;
}, {
    title: string;
    description?: string | undefined;
    isPrivate?: boolean | undefined;
}>;
export declare const updateDocumentSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    isPrivate: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    title?: string | undefined;
    description?: string | undefined;
    isPrivate?: boolean | undefined;
}, {
    title?: string | undefined;
    description?: string | undefined;
    isPrivate?: boolean | undefined;
}>;
export declare const shareDocumentSchema: z.ZodObject<{
    collaboratorId: z.ZodString;
    permission: z.ZodDefault<z.ZodEnum<["read", "write", "admin"]>>;
}, "strip", z.ZodTypeAny, {
    collaboratorId: string;
    permission: "read" | "write" | "admin";
}, {
    collaboratorId: string;
    permission?: "read" | "write" | "admin" | undefined;
}>;
export declare const createWorkspaceSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    isPublic: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    name: string;
    isPublic: boolean;
    description?: string | undefined;
}, {
    name: string;
    description?: string | undefined;
    isPublic?: boolean | undefined;
}>;
export declare const updateWorkspaceSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    isPublic: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    description?: string | null | undefined;
    isPublic?: boolean | undefined;
}, {
    name?: string | undefined;
    description?: string | null | undefined;
    isPublic?: boolean | undefined;
}>;
export declare const addWorkspaceMemberSchema: z.ZodObject<{
    userId: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<["user", "admin", "superadmin"]>>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    role: "admin" | "user" | "superadmin";
}, {
    userId: string;
    role?: "admin" | "user" | "superadmin" | undefined;
}>;
export declare const updateWorkspaceMemberSchema: z.ZodObject<{
    role: z.ZodEnum<["user", "admin", "superadmin"]>;
}, "strip", z.ZodTypeAny, {
    role: "admin" | "user" | "superadmin";
}, {
    role: "admin" | "user" | "superadmin";
}>;
export declare const workspaceIdSchema: z.ZodObject<{
    workspaceId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    workspaceId: string;
}, {
    workspaceId: string;
}>;
export declare const memberIdSchema: z.ZodObject<{
    memberId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    memberId: string;
}, {
    memberId: string;
}>;
export declare const executeCodeSchema: z.ZodObject<{
    language: z.ZodEnum<["javascript", "python", "typescript", "go", "rust"]>;
    code: z.ZodString;
    documentId: z.ZodOptional<z.ZodString>;
    version: z.ZodOptional<z.ZodString>;
    stdin: z.ZodOptional<z.ZodString>;
    timeout: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    memoryLimit: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    code: string;
    language: "javascript" | "python" | "typescript" | "go" | "rust";
    timeout: number;
    memoryLimit: number;
    documentId?: string | undefined;
    version?: string | undefined;
    stdin?: string | undefined;
}, {
    code: string;
    language: "javascript" | "python" | "typescript" | "go" | "rust";
    documentId?: string | undefined;
    version?: string | undefined;
    stdin?: string | undefined;
    timeout?: number | undefined;
    memoryLimit?: number | undefined;
}>;
export declare const cancelExecutionSchema: z.ZodObject<{
    executionId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    executionId: string;
}, {
    executionId: string;
}>;
export declare const apiResponseSchema: z.ZodObject<{
    success: z.ZodBoolean;
    data: z.ZodOptional<z.ZodUnknown>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
        details: z.ZodOptional<z.ZodUnknown>;
    }, "strip", z.ZodTypeAny, {
        code: string;
        message: string;
        details?: unknown;
    }, {
        code: string;
        message: string;
        details?: unknown;
    }>>;
    metadata: z.ZodObject<{
        requestId: z.ZodString;
        timestamp: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        requestId: string;
        timestamp: string;
    }, {
        requestId: string;
        timestamp: string;
    }>;
}, "strip", z.ZodTypeAny, {
    success: boolean;
    metadata: {
        requestId: string;
        timestamp: string;
    };
    data?: unknown;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    } | undefined;
}, {
    success: boolean;
    metadata: {
        requestId: string;
        timestamp: string;
    };
    data?: unknown;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    } | undefined;
}>;
export declare const withDefaultMetadata: <T extends Omit<z.infer<typeof apiResponseSchema>, "metadata">>(data: T) => z.infer<typeof apiResponseSchema> & {
    metadata: {
        requestId: string;
        timestamp: string;
    };
};
export type ApiResponse<T> = {
    success: true;
    data: T;
    error?: never;
    metadata?: {
        requestId: string;
        timestamp: string;
    };
} | {
    success: false;
    data?: never;
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
    metadata?: {
        requestId: string;
        timestamp: string;
    };
};
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type ShareDocumentInput = z.infer<typeof shareDocumentSchema>;
export type ExecuteCodeInput = z.infer<typeof executeCodeSchema>;
export type CancelExecutionInput = z.infer<typeof cancelExecutionSchema>;
//# sourceMappingURL=schemas.d.ts.map