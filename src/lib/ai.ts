// Lightweight OpenRouter client. The API key is NEVER hard-coded or committed:
// it lives only in the browser's localStorage, entered by the user at runtime.
// (A frontend cannot keep a key secret — move this behind a backend proxy for
// production so the key stays server-side.)

const KEY_LS = 'co.hr.ai.key.v1'
const MODEL_LS = 'co.hr.ai.model.v1'
const DEFAULT_MODEL = 'openai/gpt-4o-mini'

// App-wide key (shared by every visitor, no per-device prompt). Two sources:
//  1. A .env / host env var:  VITE_OPENROUTER_API_KEY=sk-or-v1-...
//     (set it in Vercel → Settings → Environment Variables for production.)
//  2. A runtime global:  window.CODEORIGIN_AI_KEY  (inject via a <script> tag
//     without rebuilding).
const ENV_KEY = (
  (import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined) ||
  (globalThis as { CODEORIGIN_AI_KEY?: string }).CODEORIGIN_AI_KEY
)?.trim()
const ENV_MODEL = (
  (import.meta.env.VITE_OPENROUTER_MODEL as string | undefined) ||
  (globalThis as { CODEORIGIN_AI_MODEL?: string }).CODEORIGIN_AI_MODEL
)?.trim()

export interface ChatMsg {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// OpenRouter keys are "sk-or-v1-" + 64 hex chars. If someone pastes only the
// hex part, restore the prefix so the request authenticates.
function normalizeKey(raw: string | undefined) {
  const t = (raw || '').trim()
  return /^[0-9a-fA-F]{64}$/.test(t) ? `sk-or-v1-${t}` : t
}

// A key entered in the UI (localStorage) takes precedence; otherwise the .env
// value is used. Both are trimmed/normalized so a stray newline or a missing
// prefix can't corrupt the Authorization header.
export function getAIKey() {
  return normalizeKey(localStorage.getItem(KEY_LS) || ENV_KEY || '')
}
export function setAIKey(k: string) {
  if (k.trim()) localStorage.setItem(KEY_LS, k.trim())
  else localStorage.removeItem(KEY_LS)
}
export function clearSavedKey() {
  localStorage.removeItem(KEY_LS)
}
export function hasAIKey() {
  return Boolean(getAIKey())
}
/** Where the active key comes from — helps debug precedence. */
export function keySource(): 'saved' | 'env' | 'none' {
  if (localStorage.getItem(KEY_LS)) return 'saved'
  if (ENV_KEY) return 'env'
  return 'none'
}
export function maskedKey() {
  const k = getAIKey()
  if (!k) return ''
  return k.length > 12 ? `${k.slice(0, 8)}…${k.slice(-4)}` : '••••'
}
export function getAIModel() {
  return (localStorage.getItem(MODEL_LS) || ENV_MODEL || DEFAULT_MODEL).trim()
}
export function setAIModel(m: string) {
  localStorage.setItem(MODEL_LS, m.trim() || DEFAULT_MODEL)
}

function parse(data: unknown): string {
  const d = data as { choices?: { message?: { content?: string } }[] }
  return d?.choices?.[0]?.message?.content?.trim() || '(empty response)'
}

async function fail(res: Response): Promise<never> {
  let msg = `Request failed (${res.status})`
  try {
    const e = await res.json()
    msg = e?.error?.message || msg
  } catch {
    /* ignore */
  }
  if (res.status === 401 || res.status === 503) {
    msg =
      'CodeOrigin Intelligence is not configured yet. Please contact your administrator.'
  }
  throw new Error(msg)
}

export async function askAI(
  messages: ChatMsg[],
  opts?: { signal?: AbortSignal },
): Promise<string> {
  const key = getAIKey()

  // Direct mode: a key is available in this build (dev .env / embedded).
  if (key) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'HTTP-Referer': location.origin,
        'X-Title': 'CodeOrigin.AI HR Console',
      },
      body: JSON.stringify({ model: getAIModel(), messages, temperature: 0.3 }),
      signal: opts?.signal,
    })
    if (!res.ok) await fail(res)
    return parse(await res.json())
  }

  // Proxy mode: no client key — call our serverless endpoint, which holds the
  // key server-side. Works on every device with nothing to configure in the UI.
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: getAIModel(), messages }),
    signal: opts?.signal,
  })
  if (!res.ok) await fail(res)
  return parse(await res.json())
}
