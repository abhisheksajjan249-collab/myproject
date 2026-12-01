import { defineConfig, loadEnv, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// Dev-only bridge: run the serverless functions in /api under `npm run dev`
// exactly like Vercel does in production. It dynamically imports the matching
// api/*.js handler and gives it a minimal Vercel-style (req,res).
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
          const raw = Buffer.concat(chunks).toString('utf8')
          try {
            req.body = raw ? JSON.parse(raw) : {}
          } catch {
            req.body = {}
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
          const mod = await import(pathToFileURL(file).href + '?t=' + Date.now())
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

export default defineConfig(({ mode }) => {
  // Load .env and expose the vars to the dev API handlers via process.env
  // (they read process.env, not import.meta.env).
  const env = loadEnv(mode, process.cwd(), '')
  for (const k of Object.keys(env)) {
    if (process.env[k] === undefined) process.env[k] = env[k]
  }
  // Diagnostics printed in the `npm run dev` terminal.
  const g = (s: string) => `\x1b[32m${s}\x1b[0m`
  const y = (s: string) => `\x1b[33m${s}\x1b[0m`
  console.log(
    env.DATABASE_URL
      ? g('[db] DATABASE_URL loaded from .env')
      : y('[db] DATABASE_URL MISSING — add it to .env in the project root and restart `npm run dev`'),
  )
  console.log(
    env.OPENROUTER_API_KEY
      ? g('[ai] OPENROUTER_API_KEY loaded from .env')
      : y('[ai] OPENROUTER_API_KEY missing (AI assistant will be disabled)'),
  )
  return {
    plugins: [react(), apiDevBridge()],
    server: { host: true },
  }
})
