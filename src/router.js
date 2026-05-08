class Router {
  constructor() {
    this._routes = new Map()
    this._current = null
    window.addEventListener('hashchange', () => this._handle())
  }

  on(path, handler) {
    this._routes.set(path, handler)
    return this
  }

  navigate(path) {
    window.location.hash = path === '/' ? '' : path
  }

  get current() {
    return this._current
  }

  _handle() {
    const hash = window.location.hash.slice(1) || '/'
    const handler = this._routes.get(hash) || this._routes.get('*')
    if (handler) {
      this._current = hash
      handler(hash)
    }
  }

  start() {
    this._handle()
  }
}

export const router = new Router()
