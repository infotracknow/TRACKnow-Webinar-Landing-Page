import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Serves the Vercel functions in api/ during `npm run dev`, so the form can be
// tested locally on the same origin without the Vercel CLI.
// Works for /api/<name> and /procurementwebinar/api/<name>.
function localApi() {
  return {
    name: 'local-vercel-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const match = /^(?:\/procurementwebinar)?\/api\/([a-z-]+)(?:\?.*)?$/.exec(req.url || '')
        if (!match) return next()
        try {
          const mod = await server.ssrLoadModule(`/api/${match[1]}.js`)
          const handler = mod[req.method]
          if (typeof handler !== 'function') {
            res.statusCode = 405
            return res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          }
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1')
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks),
          })
          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (err) {
          console.error(err)
          res.statusCode = 500
          res.end(JSON.stringify({ ok: false, error: 'Local API error' }))
        }
      })
    },
  }
}

// Serves the hidden dashboard page at /internal/registrations in dev, like vercel.json does in production.
function hiddenRoutes() {
  return {
    name: 'hidden-routes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query = ''] = (req.url || '').split('?')
        if (/^(?:\/procurementwebinar)?\/internal\/registrations\/?$/.test(pathname)) {
          req.url = '/procurementwebinar/registrations.html' + (query ? '?' + query : '')
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Make .env / .env.local values available to the API handlers in dev.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return {
    plugins: [react(), localApi(), hiddenRoutes()],
    base: '/procurementwebinar/',
    build: {
      rollupOptions: {
        // The landing page, plus the separate unlinked registrations dashboard.
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          registrations: resolve(import.meta.dirname, 'registrations.html'),
        },
      },
    },
  }
})
