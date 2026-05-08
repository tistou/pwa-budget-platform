import { CATEGORIES } from './store.js'

const fmt = (n) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(n)
const today = () => new Date().toISOString().slice(0, 10)

function groupByDate(entries) {
  const groups = {}
  for (const e of entries) {
    const d = e.date
    if (!groups[d]) groups[d] = []
    groups[d].push(e)
  }
  return groups
}

function friendlyDate(iso) {
  const d    = new Date(iso + 'T00:00:00')
  const now  = new Date()
  const diff = Math.round((now - d) / 86400000)
  if (diff === 0)  return 'Today'
  if (diff === 1)  return 'Yesterday'
  return d.toLocaleDateString('en-AU', { weekday: 'short', month: 'short', day: 'numeric' })
}

/* ── Stats ────────────────────────────────────────────── */
export function renderStats(container, store) {
  const { total, byCategory, thisMonth, lastMonth, count } = store.getStats()
  const catTotal = Object.values(byCategory).reduce((s, v) => s + v, 0) || 1

  const catRows = Object.entries(CATEGORIES).map(([key, cat]) => {
    const amount = byCategory[key] || 0
    const pct    = Math.round((amount / catTotal) * 100)
    return `
      <div class="cat-row">
        <div class="cat-label">
          <span>${cat.emoji}</span> ${cat.label}
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill ${cat.cssClass}" style="width:${pct}%"></div>
        </div>
        <div class="cat-amount">${fmt(amount)}</div>
      </div>
    `
  }).join('')

  container.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">All time</div>
        <div class="stat-value">${fmt(total)}</div>
        <div class="stat-sub">${count} entries</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">This month</div>
        <div class="stat-value">${fmt(thisMonth)}</div>
        <div class="stat-sub">vs ${fmt(lastMonth)} last month</div>
      </div>
    </div>
    ${count > 0 ? `
      <div class="category-breakdown" style="margin-top:12px">
        <div class="section-title" style="margin-bottom:12px;">By category</div>
        ${catRows}
      </div>
    ` : ''}
  `
}

/* ── Entry list ───────────────────────────────────────── */
export function renderEntries(container, store, filterCategory) {
  const entries = store.getEntries(filterCategory)

  if (entries.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🧾</div>
        <div class="empty-state-text">No expenses yet. Add your first one above!</div>
      </div>
    `
    return
  }

  const groups = groupByDate(entries)
  const html   = Object.entries(groups).map(([date, items]) => `
    <div class="entry-group-label">${friendlyDate(date)}</div>
    ${items.map(e => {
      const cat = CATEGORIES[e.category] || CATEGORIES.other
      return `
        <div class="entry-item" data-id="${e.id}">
          <div class="entry-cat-dot ${cat.cssClass}" style="background:var(--${cat.cssClass.replace('cat-', 'cat-')})">
            ${cat.emoji}
          </div>
          <div class="entry-info">
            <div class="entry-desc">${e.description || cat.label}</div>
            <div class="entry-meta">${cat.label}</div>
          </div>
          <div class="entry-amount">${fmt(e.amount)}</div>
          <button class="entry-delete" data-delete="${e.id}" aria-label="Delete">✕</button>
        </div>
      `
    }).join('')}
  `).join('')

  container.innerHTML = html

  container.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', () => store.deleteEntry(btn.dataset.delete))
  })
}

/* ── Full budget view ─────────────────────────────────── */
export function renderBudget(container, store) {
  container.innerHTML = `
    <div class="budget-app">

      <div class="budget-form-card">
        <div class="section-title">✏️ Add Expense</div>
        <form id="entry-form" class="entry-form" autocomplete="off">
          <div class="form-row">
            <div class="form-group">
              <label for="amount">Amount</label>
              <input type="number" id="amount" name="amount" placeholder="0.00"
                     step="0.01" min="0.01" required>
            </div>
            <div class="form-group">
              <label for="category">Category</label>
              <select id="category" name="category" required>
                ${Object.entries(CATEGORIES).map(([k, c]) =>
                  `<option value="${k}">${c.emoji} ${c.label}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="date">Date</label>
              <input type="date" id="date" name="date" value="${today()}" required>
            </div>
            <div class="form-group">
              <label for="description">Note</label>
              <input type="text" id="description" name="description" placeholder="Optional note">
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">+ Add Expense</button>
        </form>
      </div>

      <div id="stats-container"></div>

      <div class="entries-section">
        <div class="entries-header">
          <div class="section-title" style="margin-bottom:0">Expenses</div>
          <select id="filter-category" style="width:auto;font-size:0.82rem;padding:6px 10px;">
            <option value="">All categories</option>
            ${Object.entries(CATEGORIES).map(([k, c]) =>
              `<option value="${k}">${c.emoji} ${c.label}</option>`
            ).join('')}
          </select>
        </div>
        <div id="entries-container"></div>
      </div>

    </div>
  `

  const form   = container.querySelector('#entry-form')
  const filter = container.querySelector('#filter-category')

  function refresh() {
    renderStats(container.querySelector('#stats-container'), store)
    renderEntries(container.querySelector('#entries-container'), store, filter.value)
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const fd = new FormData(form)
    store.addEntry({
      amount:      fd.get('amount'),
      category:    fd.get('category'),
      date:        fd.get('date'),
      description: fd.get('description')
    })
    form.reset()
    form.querySelector('#date').value = today()
  })

  filter.addEventListener('change', refresh)

  const unsubscribe = store.onChange(refresh)
  container._budgetCleanup = unsubscribe

  refresh()
}
