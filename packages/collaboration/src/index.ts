import { WebSocketServer, WebSocket } from "ws"
import { IncomingMessage } from "node:http"
import { CollaborationRoomManager, RoomClient } from "./room-manager"

export function createCollaborationServer(
  port = Number(process.env.COLLAB_PORT) || 3002,
  roomManager = new CollaborationRoomManager()
): WebSocketServer {
  const wss = new WebSocketServer({ port })

  wss.on("connection", (socket: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`)
    const documentId = url.searchParams.get("documentId") || "default"
    const userId = url.searchParams.get("userId") || "anonymous"
    const name = url.searchParams.get("name") || "Developer"

    const client: RoomClient = {
      socket,
      presence: {
        userId,
        name,
        color: "#58a6ff",
      },
    }

    roomManager.joinRoom(documentId, client)
    const initialUpdate = roomManager.getStateVector(documentId)
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(initialUpdate)
    }

    socket.on("message", (data: Buffer) => {
      const update = new Uint8Array(data)
      roomManager.applyUpdate(documentId, update, client)
    })

    socket.on("close", () => {
      roomManager.leaveRoom(documentId, client)
    })
  })

  return wss
}

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.COLLAB_PORT) || 3002
  createCollaborationServer(port)
  console.log(`[Collaboration] Yjs WebSocket server listening on port ${port}`)
}
