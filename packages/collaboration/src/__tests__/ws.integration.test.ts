import { describe, it, expect } from "vitest"
import WebSocket from "ws"
import * as Y from "yjs"
import { createCollaborationServer } from "../index"
import { CollaborationRoomManager } from "../room-manager"

describe("Real WebSocket Collaboration & Persistence Recovery", () => {
  it("syncs two WebSocket clients, persists on disconnect, and recovers after server restart", async () => {
    let persistedState: Uint8Array | null = null
    const manager1 = new CollaborationRoomManager((_docId, state) => {
      persistedState = state
    })

    const wss1 = createCollaborationServer(0, manager1)
    const port1 = (wss1.address() as { port: number }).port

    const ws1 = new WebSocket(`ws://127.0.0.1:${port1}/?documentId=doc-ws&userId=u1&name=Alice`)
    const ws2 = new WebSocket(`ws://127.0.0.1:${port1}/?documentId=doc-ws&userId=u2&name=Bob`)

    await Promise.all([
      new Promise<void>((r) => ws1.once("open", r)),
      new Promise<void>((r) => ws2.once("open", r)),
    ])

    const doc1 = new Y.Doc()
    const doc2 = new Y.Doc()

    const receivedOn2 = new Promise<void>((resolve) => {
      ws2.on("message", (data: Buffer) => {
        Y.applyUpdate(doc2, new Uint8Array(data))
        if (doc2.getText("content").toString().includes("Hello WS")) {
          resolve()
        }
      })
    })

    doc1.on("update", (update: Uint8Array) => {
      ws1.send(update)
    })
    doc1.getText("content").insert(0, "Hello WS")

    await receivedOn2
    expect(doc2.getText("content").toString()).toBe("Hello WS")

    ws1.close()
    ws2.close()
    await new Promise((r) => setTimeout(r, 50))
    await new Promise<void>((r) => wss1.close(() => r()))

    expect(persistedState).not.toBeNull()

    // Restart collaboration server with persisted state
    const manager2 = new CollaborationRoomManager()
    manager2.getOrCreateDoc("doc-ws", persistedState!)
    const wss2 = createCollaborationServer(0, manager2)
    const port2 = (wss2.address() as { port: number }).port

    const ws3 = new WebSocket(`ws://127.0.0.1:${port2}/?documentId=doc-ws&userId=u3&name=Charlie`)
    const recoveredDoc = new Y.Doc()

    await new Promise<void>((resolve) => {
      ws3.on("message", (data: Buffer) => {
        Y.applyUpdate(recoveredDoc, new Uint8Array(data))
        resolve()
      })
    })

    expect(recoveredDoc.getText("content").toString()).toBe("Hello WS")
    ws3.close()
    await new Promise<void>((r) => wss2.close(() => r()))
  })
})
