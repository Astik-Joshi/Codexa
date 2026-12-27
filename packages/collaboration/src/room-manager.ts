import * as Y from "yjs"
import { WebSocket } from "ws"

export interface PresenceInfo {
  userId: string
  name: string
  color: string
  cursor?: { line: number; column: number }
}

export interface RoomClient {
  socket: WebSocket
  presence: PresenceInfo
}

export type PersistCallback = (documentId: string, state: Uint8Array) => Promise<void> | void
export type BroadcastCallback = (documentId: string, update: Uint8Array) => Promise<void> | void

export class CollaborationRoomManager {
  private readonly docs = new Map<string, Y.Doc>()
  private readonly clients = new Map<string, Set<RoomClient>>()

  constructor(
    private readonly onPersist?: PersistCallback,
    private readonly onRemoteBroadcast?: BroadcastCallback
  ) {}

  getOrCreateDoc(documentId: string, initialState?: Uint8Array): Y.Doc {
    let doc = this.docs.get(documentId)
    if (!doc) {
      doc = new Y.Doc()
      if (initialState && initialState.byteLength > 0) {
        Y.applyUpdate(doc, initialState, "persistence")
      }
      this.docs.set(documentId, doc)
    }
    return doc
  }

  joinRoom(documentId: string, client: RoomClient, initialState?: Uint8Array): Y.Doc {
    const doc = this.getOrCreateDoc(documentId, initialState)
    let roomClients = this.clients.get(documentId)
    if (!roomClients) {
      roomClients = new Set()
      this.clients.set(documentId, roomClients)
    }
    roomClients.add(client)
    return doc
  }

  leaveRoom(documentId: string, client: RoomClient): void {
    const roomClients = this.clients.get(documentId)
    if (!roomClients) return
    roomClients.delete(client)
    if (roomClients.size === 0) {
      this.clients.delete(documentId)
      const doc = this.docs.get(documentId)
      if (doc && this.onPersist) {
        void this.onPersist(documentId, Y.encodeStateAsUpdate(doc))
      }
    }
  }

  applyUpdate(documentId: string, update: Uint8Array, origin?: RoomClient | "redis"): void {
    const doc = this.getOrCreateDoc(documentId)
    Y.applyUpdate(doc, update, origin)

    const roomClients = this.clients.get(documentId)
    if (roomClients) {
      for (const client of roomClients) {
        if (client !== origin && client.socket.readyState === WebSocket.OPEN) {
          client.socket.send(update)
        }
      }
    }

    if (origin !== "redis" && this.onRemoteBroadcast) {
      void this.onRemoteBroadcast(documentId, update)
    }
  }

  getPresence(documentId: string): PresenceInfo[] {
    const roomClients = this.clients.get(documentId)
    if (!roomClients) return []
    return Array.from(roomClients).map((c) => c.presence)
  }

  getStateVector(documentId: string): Uint8Array {
    const doc = this.getOrCreateDoc(documentId)
    return Y.encodeStateAsUpdate(doc)
  }
}
