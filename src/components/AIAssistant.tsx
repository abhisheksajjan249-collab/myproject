import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X, Send, Loader2, KeyRound, Trash2 } from 'lucide-react'
import { useHR } from '../context/HRContext'
import {
  askAI,
  clearSavedKey,
  getAIModel,
  hasAIKey,
  keySource,
  maskedKey,
  setAIKey,
  setAIModel,
  type ChatMsg,
} from '../lib/ai'
import { leavesOnDate, todayISO, LEAVE_TYPE_META } from '../lib/leave'

function useSystemPrompt() {
  const { session, isHR, people, leaves } = useHR()
  return useMemo(() => {
    const today = todayISO()
    const out = leavesOnDate(leaves, today)
      .map((l) => {
        const p = people.find((x) => x.id === l.personId)
        return `${p ? p.firstName + ' ' + p.lastName : l.personId} (${LEAVE_TYPE_META[l.type].label})`
      })
      .join(', ')

    if (isHR) {
      const roster = people
        .map(
          (p) =>
            `- ${p.firstName} ${p.lastName} [${p.id}] ${p.role}, ${p.position}, ${p.department}, status:${p.status}`,
        )
        .join('\n')
      const pending = leaves.filter((l) => l.status === 'pending').length
      return `You are the CodeOrigin.AI HR assistant for an HR administrator. Be concise and professional. You can answer questions about the team and draft HR messages (welcome notes, approvals, announcements) when asked.
Today is ${today}.
Team (${people.length}):
${roster}
On leave today: ${out || 'nobody'}.
Pending leave requests: ${pending}.`
    }

    const me = people.find((p) => p.id === session?.personId)
    return `You are the CodeOrigin.AI assistant for an employee. Be friendly and concise. Only use the information below; do not reveal other employees' private details (salary, contact). You may help the employee draft their own leave requests or messages.
Today is ${today}.
Signed-in employee: ${me ? `${me.firstName} ${me.lastName}, ${me.position}, ${me.department}, status ${me.status}` : 'unknown'}.
People out of office today: ${out || 'nobody'}.`
  }, [session, isHR, people, leaves])
}

const HR_PROMPTS = [
  "Who's on leave today?",
  'Summarise the Engineering team',
  'Draft a welcome email for the newest hire',
]
const EMP_PROMPTS = [
  "Who's out of office today?",
  'Help me draft a 2-day casual leave request',
  'What does my profile show?',
]

export default function AIAssistant({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { isHR } = useHR()
  const system = useSystemPrompt()
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [keyInput, setKeyInput] = useState('')
  const [connected, setConnected] = useState(hasAIKey())
  const [model, setModel] = useState(getAIModel())
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 1e9, behavior: 'smooth' })
  }, [messages, busy])

  async function send(text: string) {
    const content = text.trim()
    if (!content || busy) return
    setError('')
    const next: ChatMsg[] = [...messages, { role: 'user', content }]
    setMessages(next)
    setInput('')
    setBusy(true)
    try {
      const reply = await askAI([{ role: 'system', content: system }, ...next])
      setMessages((m) => [...m, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  function connect() {
    setAIKey(keyInput)
    setAIModel(model)
    setConnected(hasAIKey())
    setKeyInput('')
    setError('')
  }

  const prompts = isHR ? HR_PROMPTS : EMP_PROMPTS

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-600 to-accent-500 px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Sparkles size={20} />
                <div>
                  <p className="font-bold leading-none">AI Assistant</p>
                  <p className="text-xs text-white/70">
                    {isHR ? 'HR copilot' : 'Your helper'} · OpenRouter
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {connected && (
                  <button
                    onClick={() => setConnected(false)}
                    className="grid h-9 w-9 place-items-center rounded-lg text-white/80 hover:bg-white/15"
                    title="Change API key"
                  >
                    <KeyRound size={17} />
                  </button>
                )}
                {messages.length > 0 && (
                  <button
                    onClick={() => setMessages([])}
                    className="grid h-9 w-9 place-items-center rounded-lg text-white/80 hover:bg-white/15"
                    title="Clear chat"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="grid h-9 w-9 place-items-center rounded-lg text-white/80 hover:bg-white/15"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {!connected ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <KeyRound size={26} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Connect AI</h3>
                  <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                    Paste your OpenRouter API key. It's stored only in this
                    browser and never sent anywhere except OpenRouter.
                  </p>
                </div>
                <div className="w-full space-y-2 text-left">
                  {keySource() !== 'none' && (
                    <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                      Active key <b className="font-mono text-slate-700">{maskedKey()}</b>{' '}
                      from <b>{keySource() === 'saved' ? 'this browser' : '.env'}</b>.
                      {keySource() === 'saved' &&
                        ' A saved key overrides .env — clear it to use .env.'}
                    </div>
                  )}
                  <input
                    type="password"
                    className="input"
                    placeholder="sk-or-v1-..."
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                  />
                  <input
                    className="input"
                    placeholder="model (e.g. openai/gpt-4o-mini)"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                  <button
                    onClick={connect}
                    disabled={!keyInput.trim()}
                    className="btn-primary w-full"
                  >
                    Save & connect
                  </button>
                  {keySource() === 'saved' && (
                    <button
                      onClick={() => {
                        clearSavedKey()
                        setConnected(hasAIKey())
                      }}
                      className="btn-ghost w-full"
                    >
                      Clear saved key & use .env
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
                  {messages.length === 0 && (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-500">
                        Ask me anything, or try:
                      </p>
                      {prompts.map((p) => (
                        <button
                          key={p}
                          onClick={() => send(p)}
                          className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div
                      key={i}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                          m.role === 'user'
                            ? 'bg-gradient-to-br from-brand-600 to-accent-500 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))}
                  {busy && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-500">
                        <Loader2 size={15} className="animate-spin" /> Thinking…
                      </div>
                    </div>
                  )}
                  {error && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
                      {error}
                    </p>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    send(input)
                  }}
                  className="flex items-center gap-2 border-t border-slate-100 p-3"
                >
                  <input
                    className="input"
                    placeholder="Ask the assistant…"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={busy || !input.trim()}
                    className="btn-primary shrink-0 px-3.5"
                  >
                    <Send size={17} />
                  </button>
                </form>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
