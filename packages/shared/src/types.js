/**
 * Shared TypeScript types used across all Codexa services.
 * These ensure type safety and consistency throughout the platform.
 */
export const rolePermissions = {
    anonymous: { read: true, write: false, admin: false },
    user: { read: true, write: true, admin: false },
    admin: { read: true, write: true, admin: true },
    superadmin: { read: true, write: true, admin: true },
};
// ==========================================
// API Response Types
// Defined in schemas.ts and re-exported via index.ts
// ==========================================
//# sourceMappingURL=types.js.map