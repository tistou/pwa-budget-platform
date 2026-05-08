import { syncManager } from '../sync/sync-manager.js'

export function initStatusBar(el) {
  let _online  = navigator.onLine
  let _syncing = false
  let _peers   = 0
  let _room    = null

  function render() {
    const dot    = _online  ? (_syncing ? 'syncing' : 'online') : 'offline'
    const label  = !_online
      ? 'Offline — working locally'
      : _peers > 1
        ? `Synced · ${_peers} device${_peers !== 1 ? 's' : ''}`
        : _room
          ? 'Connected · no other peers'
          : 'Online'

    el.innerHTML = `
      <div class="status-bar">
        <span class="status-dot ${dot}"></span>
        <span class="status-label">${label}</span>
        ${_room ? `<span style="font-size:0.7rem;color:var(--text-light);">Room: ${_room}</span>` : ''}
      </div>
    `
  }

  window.addEventListener('online',  () => { _online = true;  render() })
  window.addEventListener('offline', () => { _online = false; render() })

  syncManager.addEventListener('status', (e) => {
    _syncing = !e.detail.connected
    render()
  })

  syncManager.addEventListener('peers', (e) => {
    _peers = syncManager.getPeerCount(e.detail.roomId)
    render()
  })

  // Let tools update the active room
  window.addEventListener('activeroom', (e) => {
    _room = e.detail
    render()
  })

  render()
}

export function setActiveRoom(roomId) {
  window.dispatchEvent(new CustomEvent('activeroom', { detail: roomId }))
}
