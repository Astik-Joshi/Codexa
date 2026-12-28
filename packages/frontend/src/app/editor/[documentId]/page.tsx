"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import Editor from "@monaco-editor/react"
import * as Y from "yjs"
import { api } from "@/lib/api"

const COLLAB_BASE = process.env.NEXT_PUBLIC_COLLAB_URL || "ws://localhost:3002"

export default function EditorPage() {
  const params = useParams<{ documentId: string }>()
  const documentId = params.documentId

  const [title, setTitle] = useState("Loading...")
  const [code, setCode] = useState("")
  const [language, setLanguage] = useState("javascript")
  const [fontSize, setFontSize] = useState(14)
  const [minimap, setMinimap] = useState(false)
  const [output, setOutput] = useState("Ready.")
  const [running, setRunning] = useState(false)
  const [collabStatus, setCollabStatus] = useState("Connecting...")
  const [copied, setCopied] = useState(false)

  const ydocRef = useRef<Y.Doc | null>(null)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    api.documents
      .get(documentId)
      .then((res) => setTitle(res.document.title))
      .catch(() => setTitle("Untitled"))
  }, [documentId])

  useEffect(() => {
    const ydoc = new Y.Doc()
    ydocRef.current = ydoc
    const ytext = ydoc.getText("content")

    const ws = new WebSocket(`${COLLAB_BASE}/?documentId=${encodeURIComponent(documentId)}`)
    ws.binaryType = "arraybuffer"
    wsRef.current = ws

    ws.onopen = () => setCollabStatus("Connected")
    ws.onclose = () => setCollabStatus("Disconnected")
    ws.onerror = () => setCollabStatus("Error")

    ws.onmessage = (event) => {
      const update = new Uint8Array(event.data as ArrayBuffer)
      Y.applyUpdate(ydoc, update, "remote")
      setCode(ytext.toString())
    }

    const onUpdate = (update: Uint8Array, origin: unknown) => {
      if (origin !== "remote" && ws.readyState === WebSocket.OPEN) {
        ws.send(update)
      }
    }
    ydoc.on("update", onUpdate)

    return () => {
      ydoc.off("update", onUpdate)
      ws.close()
      ydoc.destroy()
    }
  }, [documentId])

  function handleCodeChange(nextValue: string | undefined) {
    const val = nextValue ?? ""
    setCode(val)
    const ydoc = ydocRef.current
    if (!ydoc) return
    const ytext = ydoc.getText("content")
    ydoc.transact(() => {
      ytext.delete(0, ytext.length)
      ytext.insert(0, val)
    }, "local")
  }

  async function handleRunCode() {
    setRunning(true)
    setOutput("Executing in isolated Docker container...")
    try {
      const res = await api.executions.run({
        language,
        code: code || "console.log('Hello from Codexa')",
      })
      const parts = [
        res.stdout ? res.stdout : "",
        res.stderr ? `[stderr]\n${res.stderr}` : "",
        `\n[exitCode=${res.exitCode} duration=${res.durationMs}ms timedOut=${res.timedOut}]`,
      ]
      setOutput(parts.filter(Boolean).join("\n"))
    } catch (err) {
      setOutput(`Execution error: ${err instanceof Error ? err.message : "Unknown error"}`)
    } finally {
      setRunning(false)
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  function handleDownload() {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = title || "codexa-file.txt"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="h-screen bg-background text-foreground">
      <header className="h-12 border-b border-border bg-background px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="font-mono text-sm font-semibold text-primary">
            Codexa
          </Link>
          <span className="text-[hsl(var(--muted-soft))]">/</span>
          <span className="font-mono text-sm">{title}</span>
          <span
            data-testid="collab-status"
            className="rounded bg-[hsl(var(--muted-soft))/20 px-2 py-0.5 text-[11px] text-[hsl(var(--accent))]"
          >
            {collabStatus}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Font size"
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none"
          >
            <option value={12}>12px</option>
            <option value={14}>14px</option>
            <option value={16}>16px</option>
          </select>
          <button
            type="button"
            onClick={() => setMinimap((m) => !m)}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:text-primary transition-colors"
          >
            {minimap ? "Hide Minimap" : "Minimap"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground hover:text-primary transition-colors"
          >
            Download
          </button>
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-primary focus:outline-none"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
          </select>
          <button
            onClick={handleRunCode}
            disabled={running}
            className="rounded-md bg-primary px-3 py-1 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {running ? "Running..." : "Run Code"}
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col overflow-hidden">
        <aside className="w-56 border-r border-border bg-background p-3 hidden sm:block">
          <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-soft))] mb-2">
            Explorer
          </p>
          <div className="rounded bg-background px-2 py-1.5 font-mono text-xs text-[hsl(var(--muted-soft))]">
            {title}
          </div>
        </aside>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              theme="vs-dark"
              language={language}
              value={code}
              onChange={handleCodeChange}
              options={{
                fontSize,
                minimap: { enabled: minimap },
                automaticLayout: true,
                scrollBeyondLastLine: false,
                tabSize: 2,
              }}
            />
          </div>
          <div className="h-36 border-t border-border bg-background p-3 font-mono text-xs text-[hsl(var(--muted-soft))] overflow-auto">
            <div className="text-[11px] uppercase tracking-wider text-[hsl(var(--muted-soft))] mb-1">
              Terminal / Output
            </div>
            <pre className="whitespace-pre-wrap text-background">{output}</pre>
          </div>
        </div>
      </div>
    </div>
  )
}