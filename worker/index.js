/**
 * Cloudflare Worker — y-websocket relay for Pocket Tools
 *
 * y-websocket connects to wss://HOST/ROOM_NAME (path = room name).
 * Each room maps to a Durable Object that holds the authoritative Yjs doc.
 *
 * Deploy:  wrangler deploy
 * Then set VITE_WS_URL=wss://<name>.workers.dev in Cloudflare Pages env vars.
 */
export { SignalingRoom } from './room.js'

export default {
  async fetch(request, env) {
    const url  = new URL(request.url)
    const path = url.pathname.slice(1)  // strip leading /

    if (!path || path === 'health') {
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('WebSocket upgrade required', { status: 426 })
    }

    const id   = env.ROOMS.idFromName(path)
    const stub = env.ROOMS.get(id)
    return stub.fetch(request)
  }
}
