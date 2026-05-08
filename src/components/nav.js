import { router } from '../router.js'

export function initNav(el) {
  function render() {
    const isHome = router.current === '/' || !router.current

    el.innerHTML = `
      <nav class="nav">
        ${isHome
          ? `<a href="#/" class="nav-logo" aria-label="Home">
               <span>🧰</span> Pocket Tools
             </a>`
          : `<button class="nav-back" id="nav-back-btn">
               ← Back
             </button>
             <span class="nav-title" id="nav-page-title"></span>`
        }
      </nav>
    `

    if (!isHome) {
      el.querySelector('#nav-back-btn')?.addEventListener('click', () => {
        router.navigate('/')
      })
    }
  }

  render()
  window.addEventListener('hashchange', render)
  window.addEventListener('navtitle', (e) => {
    const t = el.querySelector('#nav-page-title')
    if (t) t.textContent = e.detail
  })
}

export function setNavTitle(title) {
  window.dispatchEvent(new CustomEvent('navtitle', { detail: title }))
}
