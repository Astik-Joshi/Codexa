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
    <main className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <header className="border-b border-[#30363d] px-6 py-4 flex items-center justify-between">
        <Link href="/" className="font-mono text-lg font-semibold text-white">
          Codexa
        </Link>
        <button
          onClick={handleLogout}
          className="rounded-md border border-[#30363d] px-3 py-1.5 text-xs text-[#8b949e] hover:text-white transition-colors"
        >
          Sign out
        </button>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Workspaces</h1>
            <p className="text-sm text-[#8b949e]">Select a workspace or create a new one.</p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-4 py-2 text-sm text-[#f85149]">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New workspace name"
            className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
            className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#238636] px-4 py-2 text-sm font-medium text-white hover:bg-[#2ea043] transition-colors"
          >
            Create Workspace
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-[#8b949e]">Loading workspaces...</p>
        ) : workspaces.length === 0 ? (
          <p className="text-sm text-[#8b949e]">No workspaces yet. Create one above.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-[#58a6ff] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-medium text-white">{ws.name}</h2>
                  <span className="rounded border border-[#30363d] px-2 py-0.5 text-[10px] text-[#8b949e]">
                    {ws.isPublic ? "Public" : "Private"}
                  </span>
                </div>
                {ws.description && (
                  <p className="mt-2 text-xs text-[#8b949e] line-clamp-2">{ws.description}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
