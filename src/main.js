import './main.css'
import { router } from './router.js'
import { initNav } from './components/nav.js'
import { initStatusBar } from './components/status-bar.js'
import { renderDashboard } from './components/dashboard.js'
import { setNavTitle } from './components/nav.js'
import { tools } from './tools/registry.js'

async function bootstrap() {
  initNav(document.getElementById('nav-root'))
  initStatusBar(document.getElementById('status-root'))

  const main = document.getElementById('main-root')

  function clearMain() {
    main._budgetCleanup?.()
    main.innerHTML = ''
    main.classList.remove('iframe-mode')
  }

  // Dashboard
  router.on('/', () => {
    clearMain()
    renderDashboard(main)
  })

  // Dynamic tool routes
  for (const tool of tools) {
    if (tool.component) {
      router.on(`/${tool.id}`, async () => {
        clearMain()
        main.innerHTML = `<div class="loading"><div class="spinner"></div> Loading…</div>`
        const mod = await tool.component()
        clearMain()
        mod.mount(main)
      })
    } else if (tool.externalUrl) {
      router.on(`/${tool.id}`, () => {
        clearMain()
        setNavTitle(tool.name)
        main.classList.add('iframe-mode')
        const iframe = document.createElement('iframe')
        iframe.className = 'tool-iframe'
        iframe.src = tool.externalUrl
        iframe.title = tool.name
        main.appendChild(iframe)

        const topOffset = document.getElementById('nav-root').offsetHeight
                        + document.getElementById('status-root').offsetHeight
        iframe.style.height = `calc(100dvh - ${topOffset}px)`
      })
    }
  }

  // 404
  router.on('*', () => {
    clearMain()
    main.innerHTML = `
      <div class="empty-state" style="padding-top:80px">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-text">Page not found.</div>
        <a href="#/" class="btn btn-primary" style="margin-top:16px;display:inline-flex">← Go home</a>
      </div>
    `
  })

  router.start()
}

bootstrap()
