import { describe, it, expect } from "vitest"
import * as Y from "yjs"
import { CollaborationRoomManager } from "../room-manager"

describe("CollaborationRoomManager (Yjs CRDT)", () => {
  it("converges two concurrent Y.Doc clients editing simultaneously", () => {
    const manager = new CollaborationRoomManager()
    const docId = "doc-1"

    const clientA = new Y.Doc()
    const clientB = new Y.Doc()

    clientA.on("update", (update: Uint8Array) => {
      manager.applyUpdate(docId, update)
      Y.applyUpdate(clientB, update)
    })

    clientB.on("update", (update: Uint8Array) => {
      manager.applyUpdate(docId, update)
      Y.applyUpdate(clientA, update)
    })

    clientA.getText("content").insert(0, "Hello ")
    clientB.getText("content").insert(0, "World!")

    expect(clientA.getText("content").toString()).toBe(clientB.getText("content").toString())

    const serverDoc = manager.getOrCreateDoc(docId)
    expect(serverDoc.getText("content").toString()).toBe(clientA.getText("content").toString())
  })

  it("restores persisted state into a new room", () => {
    const manager = new CollaborationRoomManager()
    const doc = new Y.Doc()
    doc.getText("content").insert(0, "persisted code")
    const snapshot = Y.encodeStateAsUpdate(doc)

    const restored = manager.getOrCreateDoc("doc-2", snapshot)
    expect(restored.getText("content").toString()).toBe("persisted code")
  })
})
