/**
 * Durable Object — one instance per room name.
 * Implements the y-websocket binary sync protocol so the server holds the
 * authoritative Yjs document. Clients connect via WebsocketProvider (y-websocket).
 */
import * as Y           from 'yjs'
import * as encoding    from 'lib0/encoding'
import * as decoding    from 'lib0/decoding'

const MSG_SYNC      = 0
const MSG_AWARENESS = 1
const SYNC_STEP1    = 0
const SYNC_STEP2    = 1
const SYNC_UPDATE   = 2

export class SignalingRoom {
  constructor(state) {
    this.state    = state
    this.sessions = new Map()   // id -> WebSocket
    this.doc      = new Y.Doc()

    // Load persisted document before handling any connections
    this.state.blockConcurrencyWhile(async () => {
      const stored = await this.state.storage.get('ydoc')
      if (stored) Y.applyUpdate(this.doc, new Uint8Array(stored))
    })
  }

  async fetch(request) {
    const [client, server] = Object.values(new WebSocketPair())
    this._handleSession(server)
    return new Response(null, { status: 101, webSocket: client })
  }

  // ── Binary helpers ───────────────────────────────────

  _encode(fn) {
    const enc = encoding.createEncoder()
    fn(enc)
    return encoding.toUint8Array(enc)
  }

  _broadcast(data, excludeId) {
    for (const [id, ws] of this.sessions) {
      if (id === excludeId) continue
      try { ws.send(data) } catch { this.sessions.delete(id) }
    }
  }

  async _persist() {
    await this.state.storage.put('ydoc', Y.encodeStateAsUpdate(this.doc))
  }

  // ── Session handler ──────────────────────────────────

  _handleSession(ws) {
    ws.accept()
    const id = crypto.randomUUID()
    this.sessions.set(id, ws)

    // Send sync step 1 — client will respond with their state so we can diff
    ws.send(this._encode(enc => {
      encoding.writeVarUint(enc, MSG_SYNC)
      encoding.writeVarUint(enc, SYNC_STEP1)
      encoding.writeVarUint8Array(enc, Y.encodeStateVector(this.doc))
    }))

    ws.addEventListener('message', async ({ data }) => {
      const msg = data instanceof ArrayBuffer ? new Uint8Array(data) : data
      const dec = decoding.createDecoder(msg)

      try {
        const msgType = decoding.readVarUint(dec)

        if (msgType === MSG_SYNC) {
          const syncType = decoding.readVarUint(dec)

          if (syncType === SYNC_STEP1) {
            // Client is asking for our state relative to their state vector
            const clientSV = decoding.readVarUint8Array(dec)
            ws.send(this._encode(enc => {
              encoding.writeVarUint(enc, MSG_SYNC)
              encoding.writeVarUint(enc, SYNC_STEP2)
              encoding.writeVarUint8Array(enc, Y.encodeStateAsUpdate(this.doc, clientSV))
            }))
            return  // Step 1 replies are not broadcast
          }

          if (syncType === SYNC_STEP2 || syncType === SYNC_UPDATE) {
            const update = decoding.readVarUint8Array(dec)
            Y.applyUpdate(this.doc, update)
            this._persist().catch(() => {})
            // Fall through to broadcast
          }
        }
        // MSG_AWARENESS and all other types are broadcast as-is
      } catch {
        // Malformed message — still broadcast so other clients aren't blocked
      }

      this._broadcast(msg, id)
    })

    const cleanup = () => this.sessions.delete(id)
    ws.addEventListener('close', cleanup)
    ws.addEventListener('error', cleanup)
  }
}
