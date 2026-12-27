/**
 * Shared TypeScript types used across all Codexa services.
 * These ensure type safety and consistency throughout the platform.
 */
export type UserRole = "anonymous" | "user" | "admin" | "superadmin";
export interface Permission {
    read: boolean;
    write: boolean;
    admin: boolean;
}
export declare const rolePermissions: Record<UserRole, Permission>;
export interface User {
    id: string;
    email: string;
    name: string | null;
    role: UserRole;
    password?: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserPublic {
    id: string;
    email: string;
    name: string | null;
}
export interface Document {
    id: string;
    title: string;
    description: string | null;
    isPrivate: boolean;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
    collaborators: DocumentCollaborator[];
}
export type CollaborationPermission = "read" | "write" | "admin";
export interface DocumentCollaborator {
    userId: string;
    permission: CollaborationPermission;
    joinedAt: Date;
}
export interface DocumentPrivate {
    id: string;
    title: string;
    description: string | null;
    isPrivate: boolean;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
}
export type DocumentFormInput = {
    title: string;
    description?: string;
    isPrivate?: boolean;
};
export interface Workspace {
    id: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface WorkspaceMember {
    id: string;
    workspaceId: string;
    userId: string;
    role: UserRole;
    joinedAt: Date;
}
export interface WorkspaceWithMembers extends Workspace {
    members: WorkspaceMember[];
}
export interface WorkspaceFormInput {
    name: string;
    description?: string;
    isPublic?: boolean;
}
export interface ExecutionRequest {
    id: string;
    userId: string;
    documentId: string | null;
    language: ExecuteLanguage;
    code: string;
    version?: string;
    stdin: string;
    timeout: number;
    memoryLimit: number;
    status: ExecutionStatus;
    createdAt: Date;
    startedAt: Date | null;
    completedAt: Date | null;
    output: string | null;
    error: string | null;
}
export type ExecuteLanguage = "javascript" | "python" | "typescript" | "go" | "rust";
export interface ExecutionOutput {
    stdout: string;
    stderr: string;
    exitCode: number;
}
export interface ExecutionError {
    name: string;
    message: string;
    stack: string | null;
}
export type ExecutionStatus = "pending" | "running" | "completed" | "failed" | "cancelled";
export interface ExecutionSummary {
    id: string;
    language: ExecuteLanguage;
    status: ExecutionStatus;
    exitCode: number | null;
    executionTime: number | null;
}
export interface ApiContext {
    user: User;
    document: Document | null;
}
export interface WsInitMessage {
    type: "init";
    documentId: string;
    userId: string;
    token: string;
}
export interface WsOpMessage {
    type: "ops";
    ops: any[];
    delta: boolean;
}
export interface WsPresenceMessage {
    type: "presence";
    userId: string;
    cursorPosition: {
        line: number;
        column: number;
        selection: string | null;
    };
    status: "online" | "offline" | "away";
}
export interface WsSyncMessage {
    type: "sync";
    docState: string;
}
export interface RateLimitInfo {
    limit: number;
    remaining: number;
    reset: Date;
    key: string;
}
export type OptionalId<T> = T extends {
    id: infer Id;
} ? Omit<T, "id"> & {
    id?: Id | undefined;
} : T;
export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export interface PaginatedResponse<T> {
    data: T[];
    meta: PaginationMeta;
}
//# sourceMappingURL=types.d.ts.map