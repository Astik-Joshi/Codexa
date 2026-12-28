const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
const EXECUTION_BASE = process.env.NEXT_PUBLIC_EXECUTION_URL || "http://localhost:3003"

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: unknown
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("codexa_access_token")
}

export function setStoredTokens(accessToken: string, refreshToken?: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem("codexa_access_token", accessToken)
  if (refreshToken) {
    localStorage.setItem("codexa_refresh_token", refreshToken)
  }
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem("codexa_access_token")
  localStorage.removeItem("codexa_refresh_token")
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  const json = (await res.json()) as ApiResponse<T>
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || `Request failed with status ${res.status}`)
  }

  return json.data as T
}

export const api = {
  auth: {
    register: (body: { email: string; password: string; name: string }) =>
      request<{ user: { id: string; email: string; name: string }; accessToken: string; refreshToken: string }>(
        "/api/auth/register",
        { method: "POST", body: JSON.stringify(body) }
      ),
    login: (body: { email: string; password: string }) =>
      request<{ user: { id: string; email: string; name: string }; accessToken: string; refreshToken: string }>(
        "/api/auth/login",
        { method: "POST", body: JSON.stringify(body) }
      ),
    me: () => request<{ user: { id: string; email: string; name: string; role: string } }>("/api/auth/me"),
    logout: () => request<{ loggedOut: boolean }>("/api/auth/logout", { method: "POST" }),
  },
  workspaces: {
    list: () => request<{ workspaces: Array<{ id: string; name: string; description: string | null; isPublic: boolean }> }>("/api/workspaces"),
    create: (body: { name: string; description?: string; isPublic?: boolean }) =>
      request<{ workspace: { id: string; name: string } }>("/api/workspaces", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    get: (id: string) =>
      request<{
        workspace: {
          id: string
          name: string
          description: string | null
          isPublic: boolean
          ownerId: string
          members: Array<{ id: string; userId: string; role: string }>
        }
      }>(`/api/workspaces/${id}`),
    delete: (id: string) => request<{ deleted: boolean }>(`/api/workspaces/${id}`, { method: "DELETE" }),
    share: (workspaceId: string, body: { email: string; role: "view" | "edit" | "admin" }) =>
      request<{ success: boolean }>(`/api/workspaces/${workspaceId}/share`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
  documents: {
    listByWorkspace: (workspaceId: string) =>
      request<{ documents: Array<{ id: string; title: string; description: string | null; isPrivate: boolean; updatedAt: string }> }>(
        `/api/workspaces/${workspaceId}/documents`
      ),
    create: (workspaceId: string, body: { title: string; description?: string; isPrivate?: boolean }) =>
      request<{ document: { id: string; title: string } }>(`/api/workspaces/${workspaceId}/documents`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    get: (id: string) =>
      request<{ document: { id: string; title: string; description: string | null; isPrivate: boolean; workspaceId: string | null } }>(
        `/api/documents/${id}`
      ),
    rename: (id: string, title: string) =>
      request<{ document: { id: string; title: string } }>(`/api/documents/${id}/rename`, {
        method: "PATCH",
        body: JSON.stringify({ title }),
      }),
    delete: (id: string) => request<{ deleted: boolean }>(`/api/documents/${id}`, { method: "DELETE" }),
    getComments: (id: string) =>
      request<{ comments: Array<{ id: string; userId: string; documentId: string; content: string; createdAt: string; parentId?: string }> }>(`/api/documents/${id}/comments`),
    createComment: (id: string, body: { content: string; parentId?: string }) =>
      request<{ comment: { id: string; userId: string; documentId: string; content: string; createdAt: string; parentId?: string } }>(`/api/documents/${id}/comments`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
  },
  executions: {
    run: async (body: { language: string; code: string; stdin?: string; timeoutMs?: number; memoryMb?: number }) => {
      const token = getStoredToken()
      const headers: Record<string, string> = { "Content-Type": "application/json" }
      if (token) {
        headers.Authorization = `Bearer ${token}`
      }
      const res = await fetch(`${EXECUTION_BASE}/execute`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      })
      const json = (await res.json()) as ApiResponse<{
        stdout: string
        stderr: string
        exitCode: number
        durationMs: number
        timedOut: boolean
      }>
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message || "Execution failed")
      }
      return json.data
    },
  },
}
