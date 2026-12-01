import { defineConfig, loadEnv, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'

// Dev-only: mirror the Vercel `api/ai.js` serverless function so `/api/ai`
// works under `npm run dev` too. Reads the key from `.env` (server-side) so it
// is never shipped to the browser.
function devAiProxy(env: Record<string, string>): PluginOption {
  const rawKey = (env.OPENROUTER_API_KEY || env.VITE_OPENROUTER_API_KEY || '').trim()
  return {
    name: 'dev-ai-proxy',
    configureServer(server) {
      // Printed in the terminal running `npm run dev` so you can see if the key loaded.
      console.log(
        rawKey
          ? '\x1b[32m[ai] OPENROUTER_API_KEY loaded — assistant is ready.\x1b[0m'
          : '\x1b[33m[ai] OPENROUTER_API_KEY is MISSING. Add it to .env (project root) and restart `npm run dev`.\x1b[0m',
      )
      server.middlewares.use('/api/ai', (req, res) => {
        res.setHeader('content-type', 'application/json')
        const key = /^[0-9a-f]{64}$/i.test(rawKey) ? `sk-or-v1-${rawKey}` : rawKey
        // Health check: open http://localhost:5174/api/ai in a browser.
        if (req.method === 'GET') {
          res.statusCode = 200
          res.end(JSON.stringify({ ok: true, configured: Boolean(key) }))
          return
        }
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: { message: 'Method not allowed' } }))
          return
        }
        if (!key) {
          res.statusCode = 503
          res.end(JSON.stringify({ error: { message: 'AI is not configured on the server yet.' } }))
          return
        }
        let data = ''
        req.on('data', (c) => (data += c))
        req.on('end', async () => {
          try {
            const body = JSON.parse(data || '{}')
            const up = await fetch('https://openrouter.ai/api/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${key}`,
                'X-Title': 'CodeOrigin.AI HR Console',
              },
              body: JSON.stringify({
                model: body.model || 'openai/gpt-4o-mini',
                messages: body.messages || [],
                temperature: 0.3,
              }),
            })
            res.statusCode = up.status
            res.end(await up.text())
          } catch {
            res.statusCode = 500
            res.end(JSON.stringify({ error: { message: 'AI request failed.' } }))
          }
        })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), devAiProxy(env)],
    server: { host: true },
  }
})
