// Lightweight OpenRouter client. The API key is NEVER hard-coded or committed:
// it lives only in the browser's localStorage, entered by the user at runtime.
// (A frontend cannot keep a key secret — move this behind a backend proxy for
// production so the key stays server-side.)

const KEY_LS = 'co.hr.ai.key.v1'
const MODEL_LS = 'co.hr.ai.model.v1'
const DEFAULT_MODEL = 'openai/gpt-4o-mini'

export interface ChatMsg {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export function getAIKey() {
  return localStorage.getItem(KEY_LS) || ''
}
export function setAIKey(k: string) {
  if (k.trim()) localStorage.setItem(KEY_LS, k.trim())
  else localStorage.removeItem(KEY_LS)
}
export function hasAIKey() {
  return Boolean(getAIKey())
}
export function getAIModel() {
  return localStorage.getItem(MODEL_LS) || DEFAULT_MODEL
}
export function setAIModel(m: string) {
  localStorage.setItem(MODEL_LS, m.trim() || DEFAULT_MODEL)
}

export async function askAI(
  messages: ChatMsg[],
  opts?: { signal?: AbortSignal },
): Promise<string> {
  const key = getAIKey()
  if (!key) throw new Error('No API key connected.')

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

  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const e = await res.json()
      msg = e?.error?.message || msg
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }

  const data = await res.json()
  return data?.choices?.[0]?.message?.content?.trim() || '(empty response)'
}
