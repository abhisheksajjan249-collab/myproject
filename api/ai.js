// Serverless AI proxy for the "CodeOrigin Intelligence" chat assistant.
//
// The OpenRouter key lives ONLY here as a server env var (OPENROUTER_API_KEY)
// and is never shipped to the browser. POST now requires a valid session token
// (any signed-in role) so the endpoint can't be used anonymously; the in-app
// assistant already sends the token, so the experience is unchanged.
//
//   Set it once on your host:  OPENROUTER_API_KEY = sk-or-v1-...
//   (Vercel: Project → Settings → Environment Variables, then redeploy.)
import { requireAuth, readBody } from "./_auth.js";
import { callOpenRouter, aiConfigured, AIError } from "./_ai.js";

const MAX_MESSAGES = 40;
const MAX_CHARS = 8_000;

export default async function handler(req, res) {
  // Health check: open https://<your-app>/api/ai in a browser to verify setup.
  if (req.method === "GET") {
    res.status(200).json({ ok: true, configured: aiConfigured() });
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: { message: "Method not allowed" } });
    return;
  }

  // Require a valid session. Keeps the proxy from being abused anonymously.
  const auth = requireAuth(req);
  if (!auth) {
    res
      .status(401)
      .json({ error: { message: "Please sign in to use the assistant." } });
    return;
  }

  if (!aiConfigured()) {
    res
      .status(503)
      .json({ error: { message: "AI is not configured on the server yet." } });
    return;
  }

  const body = readBody(req);
  let messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length === 0) {
    res.status(400).json({ error: { message: "No messages provided." } });
    return;
  }
  // Clamp request size (message count + total characters) to protect the key.
  messages = messages.slice(-MAX_MESSAGES);
  const total = messages.reduce(
    (n, m) => n + String(m?.content || "").length,
    0,
  );
  if (total > MAX_CHARS) {
    res
      .status(413)
      .json({ error: { message: "Message is too long. Please shorten it." } });
    return;
  }

  try {
    const content = await callOpenRouter(messages, {
      model: body.model,
      temperature: 0.3,
      timeoutMs: 30_000,
    });
    // Keep the OpenRouter-compatible shape the client already parses.
    res
      .status(200)
      .json({ choices: [{ message: { role: "assistant", content } }] });
  } catch (e) {
    const status = e instanceof AIError ? e.status : 500;
    res
      .status(status)
      .json({ error: { message: e?.message || "AI request failed." } });
  }
}
