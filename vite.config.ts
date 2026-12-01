import { defineConfig, loadEnv, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'

// Dev-only: mirror the Vercel `api/ai.js` serverless function so `/api/ai`
// works under `npm run dev` too. Reads the key from `.env` (server-side) so it
// is never shipped to the browser.
function devAiProxy(env: Record<string, string>): PluginOption {
  return {
    name: 'dev-ai-proxy',
    configureServer(server) {
      server.middlewares.use('/api/ai', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }
        const raw = (env.OPENROUTER_API_KEY || env.VITE_OPENROUTER_API_KEY || '').trim()
        const key = /^[0-9a-f]{64}$/i.test(raw) ? `sk-or-v1-${raw}` : raw
        res.setHeader('content-type', 'application/json')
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
