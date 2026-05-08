# Pocket Tools

An offline-first PWA platform that hosts multiple tools in a single app. All tools work without an internet connection after the first load. Data stays on your device.

## Tools

| Tool | Description | Sync |
|------|-------------|------|
| 💰 Budget Tracker | Track shared expenses | Real-time CRDT via WebSocket |
| 📝 Markdown Notes | Write and preview markdown | Local only |
| 🗺️ GPX → SVG | Convert GPX tracks to clean SVG maps | Local only |

## Stack

- **Frontend** — Vite + vanilla JS, PWA via `vite-plugin-pwa` (Workbox)
- **Sync** — Yjs CRDT, synced over WebSocket
- **Backend** — Cloudflare Workers + Durable Objects (WebSocket signaling room)

## Getting started

### Prerequisites

- Node.js 18+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) (for the sync worker)

### Local development

**Terminal 1 — sync worker:**
```bash
wrangler dev
```

**Terminal 2 — frontend:**
```bash
npm install
VITE_WS_URL=ws://localhost:8787 npm run dev
```

The app is available at `http://localhost:5173`. Tools that don't use sync work without the worker running.

### Production build

```bash
npm run build
```

Output goes to `dist/`. The large GPX→SVG tool (`~4.8 MB`) is excluded from the service worker precache and cached at runtime on first visit instead.

## Deploying

### 1. Deploy the sync worker

```bash
wrangler deploy
# note the printed *.workers.dev URL
```

### 2. Deploy the frontend

Deploy the `dist/` folder to any static host (Cloudflare Pages, Vercel, Netlify, …).

Set the environment variable before building:

```
VITE_WS_URL=wss://pocket-tools-signaling.YOUR_SUBDOMAIN.workers.dev
```

On Cloudflare Pages this goes in **Settings → Environment variables**, then redeploy.

## Adding a tool

**Simple (static HTML tool):**

1. Drop a self-contained `index.html` into `public/tools/<id>/`
2. Add an entry to [`src/tools/registry.js`](src/tools/registry.js) with `externalUrl: '/tools/<id>/'`
3. If the file exceeds 2 MB, add `'tools/<id>/**'` to `globIgnores` in [`vite.config.js`](vite.config.js)

**JS component tool:**

1. Create a module under `src/tools/<id>/` that exports a `mount(container)` function
2. Add an entry to [`src/tools/registry.js`](src/tools/registry.js) with `component: () => import('./id/index.js')`

## Environment variables

| Variable | Description |
|----------|-------------|
| `VITE_WS_URL` | WebSocket URL of the deployed Cloudflare Worker |
