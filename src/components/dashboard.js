import { tools } from '../tools/registry.js'
import { router } from '../router.js'
import { setNavTitle } from './nav.js'

export function renderDashboard(container) {
  setNavTitle('')

  container.innerHTML = `
    <div class="dashboard">
      <h1 class="dashboard-heading">Your Tools</h1>
      <p class="dashboard-sub">All tools work offline. Your data stays on your device.</p>
      <div class="tools-grid">
        ${tools.map(tool => `
          <a
            class="tool-card"
            href="#/${tool.id}"
            style="--card-accent: ${tool.color}"
            data-id="${tool.id}"
          >
            <div class="tool-card-icon">${tool.icon}</div>
            <div class="tool-card-name">${tool.name}</div>
            <div class="tool-card-desc">${tool.description}</div>
            <span class="tool-card-badge">${tool.badge}</span>
          </a>
        `).join('')}
      </div>
    </div>
  `
}
