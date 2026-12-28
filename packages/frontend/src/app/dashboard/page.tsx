"use client"

import { useEffect, useState, FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { api, clearStoredTokens } from "@/lib/api"

interface WorkspaceItem {
  id: string
  name: string
  description: string | null
  isPublic: boolean
}

export default function DashboardPage() {
  const router = useRouter()
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([])
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.workspaces
      .list()
      .then((res) => setWorkspaces(res.workspaces))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load workspaces"))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    try {
      const res = await api.workspaces.create({ name, description: description || undefined })
      setName("")
      setDescription("")
      router.push(`/workspaces/${res.workspace.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace")
    }
  }

  async function handleLogout() {
    try {
      await api.auth.logout()
    } catch {
      // ignore
    }
    clearStoredTokens()
    router.push("/login")
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/" className="font-mono text-lg font-semibold text-primary">
          Codexa
        </Link>
        <button
          onClick={handleLogout}
          className="rounded-md border border-border px-3 py-1.5 text-xs text-[hsl(var(--muted-soft))] hover:text-foreground transition-colors"
        >
          Sign out
        </button>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="type-xl font-semibold text-foreground">Workspaces</h1>
            <p className="text-sm text-[hsl(var(--muted-soft))]">Select a workspace or create a new one.</p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-border bg-background p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New workspace name"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Create Workspace
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-[hsl(var(--muted-soft))]">Loading workspaces...</p>
        ) : workspaces.length === 0 ? (
          <p className="text-sm text-[hsl(var(--muted-soft))]">No workspaces yet. Create one above.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="rounded-lg border border-border bg-background p-4 border-border hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-medium text-foreground">{ws.name}</h2>
                  <span className="rounded border border-border px-2 py-0.5 text-[10px] text-[hsl(var(--muted-soft))]">
                    {ws.isPublic ? "Public" : "Private"}
                  </span>
                </div>
                {ws.description && (
                  <p className="mt-2 text-xs text-[hsl(var(--muted-soft))] line-clamp-2">{ws.description}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}