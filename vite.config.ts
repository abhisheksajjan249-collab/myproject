import { defineConfig, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// Robustly load .env files into process.env so the dev /api handlers (which
// read process.env) can see DATABASE_URL, OPENROUTER_API_KEY, etc. This does
// not rely on Vite's prefix filtering.
function loadDotenv(dir: string) {
  const files = [
    '.env',
    '.env.local',
    '.env.development',
    '.env.development.local',
  ]
  for (const name of files) {
    const file = path.join(dir, name)
    if (!fs.existsSync(file)) continue
    const text = fs.readFileSync(file, 'utf8')
    for (const line of text.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const eq = t.indexOf('=')
      if (eq < 0) continue
      const key = t.slice(0, eq).trim()
      let val = t.slice(eq + 1).trim()
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1)
      }
      if (process.env[key] === undefined || process.env[key] === '') {
        process.env[key] = val
      }
    }
  }
}

function apiDevBridge(): PluginOption {
  return {
    name: 'api-dev-bridge',
    configureServer(server) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      server.middlewares.use(async (req: any, res: any, next: any) => {
        if (!req.url || !req.url.startsWith('/api/')) return next()
        const clean = req.url.split('?')[0]
        const file = path.join(process.cwd(), clean) + '.js'
        if (!fs.existsSync(file)) return next()

        const qIndex = req.url.indexOf('?')
        req.query = Object.fromEntries(
          new URLSearchParams(qIndex >= 0 ? req.url.slice(qIndex + 1) : ''),
        )

        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method || '')) {
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const raw = Buffer.concat(chunks)
          // Keep the raw bytes available for binary uploads (file endpoints),
          // and parse JSON only for JSON requests.
          req.rawBody = raw
          const ct = (req.headers['content-type'] || '') as string
          if (!ct || ct.includes('application/json')) {
            try {
              req.body = raw.length ? JSON.parse(raw.toString('utf8')) : {}
            } catch {
              req.body = {}
            }
          } else {
            req.body = undefined
          }
        }

        res.status = (code: number) => {
          res.statusCode = code
          return res
        }
        res.json = (obj: unknown) => {
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify(obj))
        }

        try {
          // Load the whole /api module graph consistently (no per-file cache
          // busting, which could pair a new route with a stale dependency).
          const mod = await import(pathToFileURL(file).href)
          await mod.default(req, res)
        } catch (e) {
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: String((e as Error)?.message || e) }))
        }
      })
    },
  }
}

export default defineConfig(() => {
  loadDotenv(process.cwd())
  const g = (s: string) => `\x1b[32m${s}\x1b[0m`
  const y = (s: string) => `\x1b[33m${s}\x1b[0m`
  console.log(
    process.env.DATABASE_URL
      ? g('[db] DATABASE_URL loaded ✓')
      : y(
          '[db] DATABASE_URL MISSING — put it in .env in the project root and restart `npm run dev`',
        ),
  )
  console.log(
    process.env.OPENROUTER_API_KEY
      ? g('[ai] OPENROUTER_API_KEY loaded ✓')
      : y('[ai] OPENROUTER_API_KEY missing (AI disabled)'),
  )
  return {
    plugins: [react(), apiDevBridge()],
    server: { host: true },
  }
})
