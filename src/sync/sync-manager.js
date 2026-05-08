import * as Y from 'yjs'
import { WebsocketProvider } from 'y-websocket'
import { IndexeddbPersistence } from 'y-indexeddb'

const WS_URL = import.meta.env.VITE_WS_URL

class SyncManager extends EventTarget {
  constructor() {
    super()
    this._docs      = new Map()   // roomId -> { doc, persistence }
    this._providers = new Map()   // roomId -> WebsocketProvider
  }

  /** Get (or create) the Yjs document for a room. Persisted to IndexedDB. */
  getDoc(roomId) {
    if (!this._docs.has(roomId)) {
      const doc         = new Y.Doc()
      const persistence = new IndexeddbPersistence(`pt:${roomId}`, doc)
      persistence.on('synced', () => {
        this.dispatchEvent(new CustomEvent('persisted', { detail: { roomId } }))
      })
      this._docs.set(roomId, { doc, persistence })
    }
    return this._docs.get(roomId).doc
  }

  /**
   * Connect to a room via WebSocket.
   * No-ops and returns null if VITE_WS_URL is not configured (offline-only mode).
   */
  connect(roomId) {
    if (this._providers.has(roomId)) return this._providers.get(roomId)

    if (!WS_URL) {
      console.warn('[sync] VITE_WS_URL not set — running offline-only')
      return null
    }

    const doc      = this.getDoc(roomId)
    const provider = new WebsocketProvider(WS_URL, `pt:${roomId}`, doc, {
      connect: true
    })

    provider.on('status', (ev) => {
      this.dispatchEvent(new CustomEvent('status', {
        detail: { roomId, connected: ev.status === 'connected' }
      }))
    })

    provider.awareness.on('change', () => {
      this.dispatchEvent(new CustomEvent('peers', { detail: { roomId } }))
    })

    this._providers.set(roomId, provider)
    return provider
  }

  disconnect(roomId) {
    const p = this._providers.get(roomId)
    if (p) { p.destroy(); this._providers.delete(roomId) }
  }

  isConnected(roomId) {
    return this._providers.get(roomId)?.wsconnected ?? false
  }

  getPeerCount(roomId) {
    return this._providers.get(roomId)?.awareness?.getStates()?.size ?? 0
  }
}

export const syncManager = new SyncManager()
