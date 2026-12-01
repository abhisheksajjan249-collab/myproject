// AI client for the "CodeOrigin Intelligence" assistant.
//
// The browser NEVER holds the API key. Every request goes to our own
// same-origin endpoint `/api/ai`, handled by:
//   • local dev  -> the middleware in vite.config.ts
//   • production -> the serverless function in api/ai.js
// Both read OPENROUTER_API_KEY from the server environment. Because the call is
// same-origin and relative, it behaves identically on laptop and mobile — no
// localhost URLs, no CORS, and no per-device localStorage key.

import { getToken } from "./api";

const MODEL_LS = "co.hr.ai.model.v1";
const DEFAULT_MODEL = "openai/gpt-4o-mini";

export interface ChatMsg {
  role: "system" | "user" | "assistant";
  content: string;
}

export function getAIModel() {
  return localStorage.getItem(MODEL_LS) || DEFAULT_MODEL;
}
export function setAIModel(m: string) {
  localStorage.setItem(MODEL_LS, m.trim() || DEFAULT_MODEL);
}

function parseReply(data: unknown): string {
  const d = data as { choices?: { message?: { content?: string } }[] };
  return d?.choices?.[0]?.message?.content?.trim() || "(empty response)";
}

export async function askAI(
  messages: ChatMsg[],
  opts?: { signal?: AbortSignal },
): Promise<string> {
  let res: Response;
  try {
    res = await fetch("/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: JSON.stringify({ model: getAIModel(), messages }),
      signal: opts?.signal,
    });
  } catch {
    throw new Error(
      "Cannot reach the assistant. Check your connection and try again.",
    );
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const e = await res.json();
      msg = e?.error?.message || msg;
    } catch {
      /* response was not JSON */
    }
    if (res.status === 503) {
      msg =
        "AI key not found on the server. Add OPENROUTER_API_KEY to .env and restart `npm run dev` (local), or to your Vercel env vars and redeploy.";
    }
    // For other statuses (401 sign-in, 413 too long, 429/5xx) the server
    // already returns a clear message, which we surface as-is above.
    throw new Error(msg);
  }

  return parseReply(await res.json());
}
