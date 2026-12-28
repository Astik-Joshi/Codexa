import { useState, useCallback } from "react"
import Link from "next/link"
import { api } from "@/lib/api"

interface SharePermission {
  role: "view" | "edit" | "admin"
  userId: string
  email: string
}

export function ShareDialog({ workspaceId, onClose }: { workspaceId: string; onClose?: () => void }) {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<"view" | "edit" | "admin">("edit")
  const [permissions, setPermissions] = useState<SharePermission[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const addPermission = useCallback(async () => {
    if (!email.trim()) return
    setError(null)
    try {
      await api.workspaces.share(workspaceId, { email, role })
      setPermissions((prev) => [
        ...prev,
        { role, userId: crypto.randomUUID(), email: email.trim() },
      ])
      setEmail("")
      setRole("edit")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to share")
    }
  }, [email, role, workspaceId])

  const removePermission = useCallback(
    (userId: string) => {
      setPermissions((prev) => prev.filter((p) => p.userId !== userId))
    },
    []
  )

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-zxl z-50 flex items-center justify-center p-4">
      <div className="bg-background rounded-lg border border-border w-full max-w-md mx-4 p-6">
        <h2 className="font-medium text-foreground mb-4">Share Workspace</h2>
        <p className="text-muted-soft mb-6">Enter an email address and permission role</p>

        {error && (
          <div className="rounded-md border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-md border-success/40 bg-success/10 px-4 py-2 text-sm text-success mb-4">
            Permission added successfully
          </div>
        )}

        <form
          onSubmit={e => {
            e.preventDefault()
            addPermission()
          }}
        >
          <div className="mb-4">
            <label className="block text-sm text-foreground mb-2">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-foreground w-full focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm text-foreground mb-2">
              Permission role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "view" | "edit" | "admin")}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-foreground w-full focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="edit">Edit (can modify and invite others)</option>
              <option value="view">View (can read only)</option>
              <option value="admin">Admin (full control)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full rounded-md border border-primary bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Share
          </button>
        </form>

        <div className="mt-6 text-xs text-muted-soft">
          Current permissions:{" "}
          {permissions.length === 0 && " None yet"}
          {permissions.map((perm) => (
            <span
              key={perm.userId}
              className="ml-2 rounded border-border px-1.5 py-0.5 text-[10px] text-muted"
            >
              {perm.email} ({perm.role})
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}