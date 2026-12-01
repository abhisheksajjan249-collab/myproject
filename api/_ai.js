// Shared server-side AI helpers. The OpenRouter key lives ONLY on the server
// (process.env.OPENROUTER_API_KEY) and is never shipped to the browser.
//
// Everything AI-related funnels through here so there is a single place that:
//   • restores a bare 64-hex key to the sk-or-v1- form,
//   • enforces an allow-list of models,
//   • applies a request timeout,
//   • does lightweight in-memory per-user rate limiting.

export const DEFAULT_MODEL = "openai/gpt-4o-mini";

// Only these models may be requested. Anything else falls back to the default,
// so a tampered client cannot drive traffic to an arbitrary/expensive model.
export const ALLOWED_MODELS = [
  "openai/gpt-4o-mini",
  "openai/gpt-4o",
  "openai/gpt-4.1-mini",
  "anthropic/claude-3.5-haiku",
  "anthropic/claude-3.5-sonnet",
  "google/gemini-flash-1.5",
  "meta-llama/llama-3.1-70b-instruct",
];

export function sanitizeModel(m) {
  return typeof m === "string" && ALLOWED_MODELS.includes(m)
    ? m
    : DEFAULT_MODEL;
}

// Resolve the API key from the environment, tolerating a bare 64-hex value.
export function resolveKey() {
  const raw = (process.env.OPENROUTER_API_KEY || "").trim();
  return /^[0-9a-f]{64}$/i.test(raw) ? `sk-or-v1-${raw}` : raw;
}

export function aiConfigured() {
  return Boolean(resolveKey());
}

// ── In-memory rate limiter ─────────────────────────────────────────────────
// Keyed by user id. Note: serverless instances don't share memory, so this is
// a best-effort per-instance guard (a fine first line of defence without a new
// DB table). Swap for a Redis/Neon-backed counter if you need global limits.
const buckets = new Map();

export function rateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    const retryMs = windowMs - (now - hits[0]);
    return { ok: false, retryMs };
  }
  hits.push(now);
  buckets.set(key, hits);
  return { ok: true };
}

// Thrown so handlers can map { status, message } straight onto the response.
export class AIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Call OpenRouter chat-completions and return the assistant's text.
 * Throws AIError with an HTTP-ish status on failure.
 */
export async function callOpenRouter(
  messages,
  { model, temperature = 0.3, timeoutMs = 20_000 } = {},
) {
  const key = resolveKey();
  if (!key) throw new AIError(503, "AI is not configured on the server yet.");
  if (!Array.isArray(messages) || messages.length === 0)
    throw new AIError(400, "No messages provided.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let upstream;
  try {
    upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "X-Title": "CodeOrigin.AI HR Console",
      },
      body: JSON.stringify({
        model: sanitizeModel(model),
        messages,
        temperature,
      }),
      signal: controller.signal,
    });
  } catch (e) {
    if (e?.name === "AbortError")
      throw new AIError(504, "AI request timed out.");
    throw new AIError(502, "Could not reach the AI service.");
  } finally {
    clearTimeout(timer);
  }

  let data;
  try {
    data = await upstream.json();
  } catch {
    throw new AIError(502, "AI returned an unreadable response.");
  }
  if (!upstream.ok) {
    throw new AIError(
      upstream.status,
      data?.error?.message || "AI request failed.",
    );
  }
  return (data?.choices?.[0]?.message?.content || "").trim();
}
