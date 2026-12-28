"use client"

import { useEffect, useState, FormEvent } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { api } from "@/lib/api"
import { ShareDialog } from "./documents/[documentId]/share-dialog"

interface WorkspaceDocument {
  id: string
  title: string
  description?: string
  isPrivate: boolean
}

export default function WorkspacePage() {
  const params = useParams<{ workspaceId: string }>()
  const workspaceId = params.workspaceId
  const router = useRouter()

  const [documents, setDocuments] = useState<WorkspaceDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openShare, setOpenShare] = useState(false)
  const [newTitle, setNewTitle] = useState("")

  useEffect(() => {
    api.documents
      .listByWorkspace(workspaceId)
      .then((res: any) => setDocuments(res.documents || []))
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load documents")
      )
      .finally(() => setLoading(false))
  }, [workspaceId])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    const nameTrimmed = newTitle.trim()
    if (!nameTrimmed) return
    setError(null)
    try {
      const res: any = await api.documents.create(workspaceId, { title: nameTrimmed })
      router.push(`/workspaces/${workspaceId}/documents/${res.document.id}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create document")
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="font-mono text-lg font-semibold text-primary">
          Codexa
        </Link>
        <div className="flex items-center gap-2">
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              type="text"
              placeholder="New document..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !newTitle.trim()}
              className="rounded-md border border-border bg-background px-3 py-1.5 text-xs text-foreground hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create
            </button>
          </form>
          <span className="text-border">/</span>
          <span className="font-mono text-sm text-foreground">{workspaceId}</span>
        </div>
        <button
          onClick={() => setOpenShare(true)}
          className="rounded-md border border-border bg-background px-3 py-1.5 text-xs text-foreground hover:text-primary transition-colors"
        >
          Share
        </button>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        {loading ? (
          <p className="text-sm text-[hsl(var(--muted-soft))]">Loading documents...</p>
        ) : error ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <Link
                key={doc.id}
                href={`/workspaces/${workspaceId}/documents/${doc.id}`}
                className="rounded-lg border border-border bg-background p-4 border-border hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-medium text-foreground">{doc.title}</h2>
                  <span className="rounded border border-border px-2 py-0.5 text-[10px] text-[hsl(var(--muted-soft))]">
                    {doc.isPrivate ? "Private" : "Public"}
                  </span>
                </div>
                {doc.description && (
                  <p className="mt-2 text-xs text-[hsl(var(--muted-soft))] line-clamp-2">
                    {doc.description}
                  </p>
                )}
              </Link>
            ))}
            {documents.length === 0 && (
              <p className="text-sm text-[hsl(var(--muted-soft))] col-span-full">
                No documents yet. Create your first document above!
              </p>
            )}
          </div>
        )}
      </div>

      {openShare && <ShareDialog workspaceId={workspaceId} onClose={() => setOpenShare(false)} />}
    </main>
  )
}