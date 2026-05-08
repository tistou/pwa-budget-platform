import { syncManager } from '../../sync/sync-manager.js'

export const CATEGORIES = {
  food:      { label: 'Food',      emoji: '🍔', cssClass: 'cat-food' },
  housing:   { label: 'Housing',   emoji: '🏠', cssClass: 'cat-housing' },
  transport: { label: 'Transport', emoji: '🚗', cssClass: 'cat-transport' },
  leisure:   { label: 'Leisure',   emoji: '🎮', cssClass: 'cat-leisure' },
  other:     { label: 'Other',     emoji: '📦', cssClass: 'cat-other' }
}

export class BudgetStore {
  constructor(roomId) {
    this._roomId  = roomId
    this._doc     = syncManager.getDoc(roomId)
    this._entries = this._doc.getArray('budget_v1')
    this._listeners = new Set()

    this._entries.observe(() => this._notify())
  }

  connect() {
    return syncManager.connect(this._roomId)
  }

  addEntry({ amount, category, date, description }) {
    const entry = {
      id:          crypto.randomUUID(),
      amount:      Math.round(parseFloat(amount) * 100) / 100,
      category,
      date,
      description: (description || '').trim(),
      created_at:  new Date().toISOString()
    }
    this._doc.transact(() => this._entries.push([entry]))
    return entry
  }

  deleteEntry(id) {
    const idx = this._entries.toArray().findIndex(e => e.id === id)
    if (idx !== -1) this._doc.transact(() => this._entries.delete(idx, 1))
  }

  updateEntry(id, updates) {
    const arr = this._entries.toArray()
    const idx = arr.findIndex(e => e.id === id)
    if (idx === -1) return
    const updated = { ...arr[idx], ...updates }
    this._doc.transact(() => {
      this._entries.delete(idx, 1)
      this._entries.insert(idx, [updated])
    })
  }

  getEntries(filterCategory = '') {
    let arr = this._entries.toArray()
    if (filterCategory) arr = arr.filter(e => e.category === filterCategory)
    return arr.sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  }

  getStats() {
    const all   = this._entries.toArray()
    const total = all.reduce((s, e) => s + e.amount, 0)

    const byCategory = {}
    for (const e of all) {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
    }

    const now   = new Date()
    const thisM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const lastM = (() => {
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    })()

    const thisMonth = all.filter(e => e.date.startsWith(thisM)).reduce((s, e) => s + e.amount, 0)
    const lastMonth = all.filter(e => e.date.startsWith(lastM)).reduce((s, e) => s + e.amount, 0)

    return { total, byCategory, thisMonth, lastMonth, count: all.length }
  }

  onChange(fn) {
    this._listeners.add(fn)
    return () => this._listeners.delete(fn)
  }

  destroy() {
    syncManager.disconnect(this._roomId)
    this._listeners.clear()
  }

  _notify() {
    for (const fn of this._listeners) fn()
  }
}
