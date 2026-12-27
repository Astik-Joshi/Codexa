"use client"

import { useEffect, useState, FormEvent } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { api } from "@/lib/api"

export default function WorkspaceDetailPage() {
  const params = useParams<{ workspaceId: string }>()
  const router = useRouter()
  const workspaceId = params.workspaceId

  const [workspace, setWorkspace] = useState<{
    id: string
    name: string
    description: string | null
    members: Array<{ id: string; userId: string; role: string }>
  } | null>(null)
  const [documents, setDocuments] = useState<
    Array<{ id: string; title: string; isPrivate: boolean; updatedAt: string }>
  >([])
  const [docTitle, setDocTitle] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      api.workspaces.get(workspaceId),
      api.documents.listByWorkspace(workspaceId),
    ])
      .then(([wsRes, docRes]) => {
        setWorkspace(wsRes.workspace)
        setDocuments(docRes.documents)
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load workspace"))
  }, [workspaceId])

  async function handleCreateDoc(e: FormEvent) {
    e.preventDefault()
    if (!docTitle.trim()) return
    try {
      const res = await api.documents.create(workspaceId, { title: docTitle })
      setDocTitle("")
      router.push(`/editor/${res.document.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create document")
    }
  }

  return (
    <main className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <header className="border-b border-[#30363d] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 text-sm">
          <Link href="/dashboard" className="text-[#8b949e] hover:text-white">
            Workspaces
          </Link>
          <span className="text-[#30363d]">/</span>
          <span className="font-medium text-white">{workspace?.name || "Loading..."}</span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-8 space-y-8">
        {error && (
          <div className="rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-4 py-2 text-sm text-[#f85149]">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreateDoc}
          className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 flex gap-3"
        >
          <input
            type="text"
            required
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="New file name (e.g. main.ts)"
            className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-white focus:border-[#58a6ff] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#1f6feb] px-4 py-2 text-sm font-medium text-white hover:bg-[#388bfd] transition-colors"
          >
            New Document
          </button>
        </form>

        <section className="space-y-3">
          <h2 className="text-lg font-medium text-white">Documents</h2>
          {documents.length === 0 ? (
            <p className="text-sm text-[#8b949e]">No documents in this workspace yet.</p>
          ) : (
            <div className="divide-y divide-[#30363d] rounded-lg border border-[#30363d] bg-[#161b22]">
              {documents.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/editor/${doc.id}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-[#1c2128] transition-colors"
                >
                  <span className="font-mono text-sm text-white">{doc.title}</span>
                  <span className="text-xs text-[#8b949e]">Open in Editor →</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {workspace && (
          <section className="space-y-3">
            <h2 className="text-lg font-medium text-white">Members ({workspace.members.length})</h2>
            <div className="divide-y divide-[#30363d] rounded-lg border border-[#30363d] bg-[#161b22]">
              {workspace.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="font-mono text-xs text-[#8b949e]">{m.userId}</span>
                  <span className="rounded border border-[#30363d] px-2 py-0.5 text-xs text-[#58a6ff]">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
