import { BudgetStore } from './store.js'
import { renderBudget } from './ui.js'
import { setNavTitle } from '../../components/nav.js'
import { setActiveRoom } from '../../components/status-bar.js'
import { syncManager } from '../../sync/sync-manager.js'
import { router } from '../../router.js'

const ROOM_KEY = 'pt:budget:room'

function showRoomDialog(container) {
  return new Promise((resolve) => {
    const saved = localStorage.getItem(ROOM_KEY) || ''

    const overlay = document.createElement('div')
    overlay.className = 'room-dialog-overlay'
    overlay.innerHTML = `
      <div class="room-dialog">
        <h2>🔑 Join a Budget Room</h2>
        <p>
          Enter a shared project name to sync expenses across devices in real-time.
          Leave blank to work privately (local only).
        </p>
        <div class="form-group">
          <label for="room-input">Project Name (Room ID)</label>
          <input id="room-input" type="text" placeholder="e.g. family-2024"
                 value="${saved}" spellcheck="false" autocapitalize="none">
        </div>
        <div class="room-dialog-actions">
          <button class="btn btn-ghost" id="room-cancel">Cancel</button>
          <button class="btn btn-primary" id="room-confirm">Continue</button>
        </div>
      </div>
    `

    document.body.appendChild(overlay)

    overlay.querySelector('#room-input').focus()

    overlay.querySelector('#room-confirm').addEventListener('click', () => {
      const room = overlay.querySelector('#room-input').value.trim() || 'private'
      localStorage.setItem(ROOM_KEY, room)
      document.body.removeChild(overlay)
      resolve(room)
    })

    overlay.querySelector('#room-cancel').addEventListener('click', () => {
      document.body.removeChild(overlay)
      resolve(null)
    })

    overlay.querySelector('#room-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') overlay.querySelector('#room-confirm').click()
    })
  })
}

export async function mount(container) {
  setNavTitle('Budget Tracker')

  let roomId = localStorage.getItem(ROOM_KEY)

  // First visit — show dialog
  if (!roomId) {
    roomId = await showRoomDialog(container)
    if (!roomId) {
      roomId = `private-${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem(ROOM_KEY, roomId)
    }
  }

  const store = new BudgetStore(roomId)

  // Show room chip in header
  container.innerHTML = `
    <div class="tool-page-header">
      <div class="tool-page-title">💰 Budget Tracker</div>
      <div class="tool-page-meta">
        <span class="room-chip" id="room-chip" title="Click to change room">
          🔑 ${roomId}
        </span>
        <span style="color:var(--text-light)">·</span>
        <span id="sync-peers-label" style="font-size:0.75rem;color:var(--text-muted)">Connecting…</span>
        <button class="btn btn-ghost btn-sm" id="leave-room-btn" title="Leave room and clear saved room name">
          Leave room
        </button>
      </div>
    </div>
    <div id="budget-root"></div>
  `

  setActiveRoom(roomId)

  // Room chip → change room
  container.querySelector('#room-chip').addEventListener('click', async () => {
    const newRoom = await showRoomDialog(container)
    if (newRoom) {
      store.destroy()
      localStorage.setItem(ROOM_KEY, newRoom)
      mount(container)
    }
  })

  // Leave room → clear stored room, disconnect, go home
  container.querySelector('#leave-room-btn').addEventListener('click', () => {
    store.destroy()
    localStorage.removeItem(ROOM_KEY)
    setActiveRoom(null)
    router.navigate('/')
  })

  // Connect sync
  const provider = store.connect()

  if (!provider) {
    const el = container.querySelector('#sync-peers-label')
    if (el) el.textContent = 'Sync not configured (VITE_WS_URL missing)'
  }

  function updatePeers() {
    const peers = syncManager.getPeerCount(roomId)
    const el    = container.querySelector('#sync-peers-label')
    if (el) el.textContent = peers > 1 ? `${peers} peers online` : 'Waiting for peers…'
  }

  syncManager.addEventListener('peers',  updatePeers)
  syncManager.addEventListener('status', updatePeers)

  // Render the budget UI
  renderBudget(container.querySelector('#budget-root'), store)
}

export function unmount(container) {
  container._budgetCleanup?.()
}
