// Serverless AI proxy (Vercel / any Node function host).
// The key lives ONLY here as a server env var — never shipped to the browser,
// so every device can use AI with no client-side key and no prompt.
//
// Set it once on your host:  OPENROUTER_API_KEY = sk-or-v1-...
// (Vercel: Project → Settings → Environment Variables, then redeploy.)

export default async function handler(req, res) {
  const raw = (process.env.OPENROUTER_API_KEY || '').trim()
  // Accept a bare 64-hex key by restoring the sk-or-v1- prefix.
  const key = /^[0-9a-f]{64}$/i.test(raw) ? `sk-or-v1-${raw}` : raw

  // Health check: open https://<your-app>/api/ai in a browser to verify setup.
  if (req.method === 'GET') {
    res.status(200).json({ ok: true, configured: Boolean(key) })
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: { message: 'Method not allowed' } })
    return
  }

  if (!key) {
    res.status(503).json({
      error: { message: 'AI is not configured on the server yet.' },
    })
    return
  }

  try {
    const body =
      typeof req.body === 'object' && req.body
        ? req.body
        : JSON.parse(req.body || '{}')

    const upstream = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          'X-Title': 'CodeOrigin.AI HR Console',
        },
        body: JSON.stringify({
          model: body.model || 'openai/gpt-4o-mini',
          messages: Array.isArray(body.messages) ? body.messages : [],
          temperature: 0.3,
        }),
      },
    )

    const data = await upstream.json()
    res.status(upstream.status).json(data)
  } catch {
    res.status(500).json({ error: { message: 'AI request failed.' } })
  }
}
