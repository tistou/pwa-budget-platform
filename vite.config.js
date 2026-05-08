import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'fs'
import path from 'path'

const staticToolPaths = ['/tools/static-demo', '/tools/gpxtosvg']

const serveStaticTools = {
  name: 'serve-static-tools',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const hit = staticToolPaths.find(p => req.url === p + '/' || req.url === p)
      if (hit) {
        const file = path.resolve('public' + hit + '/index.html')
        if (fs.existsSync(file)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(fs.readFileSync(file))
          return
        }
      }
      next()
    })
  }
}

export default defineConfig({
  plugins: [
    serveStaticTools,
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Pocket Tools',
        short_name: 'PocketTools',
        description: 'Offline-first modular tool platform',
        theme_color: '#7C6FFF',
        background_color: '#F5F3FF',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        id: '/',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webp}'],
        globIgnores: ['tools/gpxtosvg/**'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/tools\/static-demo/, /^\/tools\/gpxtosvg/],
        runtimeCaching: [
          {
            // Cache external CDN resources (e.g. marked.js, three.js, chart.js, etc.)
            urlPattern: ({ url }) =>
              ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com', 'cdn.skypack.dev']
                .some(host => url.hostname.includes(host)),
            handler: 'CacheFirst',
            options: {
              cacheName: 'external-cdn-v1',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /^https?:\/\/[^/]+\/tools\/(static-demo|gpxtosvg)\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-tools-v1',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: ({ url }) =>
              ['fonts.googleapis.com', 'fonts.gstatic.com'].some(h => url.hostname.includes(h)),
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-v1',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ]
})
