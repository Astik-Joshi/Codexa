"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import * as Y from "yjs"
import { api } from "@/lib/api"

const COLLAB_BASE = process.env.NEXT_PUBLIC_COLLAB_URL || "ws://localhost:3002"

export default function EditorPage() {
  const params = useParams<{ documentId: string }>()
  const documentId = params.documentId

  const [title, setTitle] = useState("Loading...")
  const [code, setCode] = useState("")
  const [language, setLanguage] = useState("javascript")
  const [output, setOutput] = useState("Ready.")
  const [running, setRunning] = useState(false)
  const [collabStatus, setCollabStatus] = useState("Connecting...")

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

  function handleCodeChange(nextValue: string) {
    setCode(nextValue)
    const ydoc = ydocRef.current
    if (!ydoc) return
    const ytext = ydoc.getText("content")
    ydoc.transact(() => {
      ytext.delete(0, ytext.length)
      ytext.insert(0, nextValue)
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

  return (
    <div className="h-screen flex flex-col bg-[#0d1117] text-[#e6edf3]">
      <header className="h-12 border-b border-[#30363d] px-4 flex items-center justify-between bg-[#161b22]">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="font-mono text-sm font-semibold text-[#58a6ff]">
            Codexa
          </Link>
          <span className="text-[#30363d]">/</span>
          <span className="font-mono text-sm text-white">{title}</span>
          <span
            data-testid="collab-status"
            className="rounded bg-[#238636]/20 px-2 py-0.5 text-[11px] text-[#3fb950]"
          >
            {collabStatus}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded border border-[#30363d] bg-[#0d1117] px-2 py-1 text-xs text-white"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
          </select>
          <button
            onClick={handleRunCode}
            disabled={running}
            className="rounded bg-[#238636] px-3 py-1 text-xs font-medium text-white hover:bg-[#2ea043] disabled:opacity-50"
          >
            {running ? "Running..." : "Run Code"}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-56 border-r border-[#30363d] bg-[#161b22] p-3 hidden sm:block">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8b949e] mb-2">
            Explorer
          </p>
          <div className="rounded bg-[#1c2128] px-2 py-1.5 font-mono text-xs text-white">
            {title}
          </div>
        </aside>

        <div className="flex-1 flex flex-col">
          <textarea
            aria-label="Code Editor"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            spellCheck={false}
            placeholder="// Start typing to collaborate in real time..."
            className="flex-1 w-full resize-none bg-[#0d1117] p-4 font-mono text-sm text-[#e6edf3] focus:outline-none"
          />
          <div className="h-36 border-t border-[#30363d] bg-[#161b22] p-3 font-mono text-xs text-[#8b949e] overflow-auto">
            <div className="text-[11px] uppercase tracking-wider text-[#8b949e] mb-1">
              Terminal / Output
            </div>
            <pre className="whitespace-pre-wrap text-[#e6edf3]">{output}</pre>
          </div>
        </div>
      </div>
    </div>
  )
}
