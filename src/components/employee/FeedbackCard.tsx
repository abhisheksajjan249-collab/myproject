import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquarePlus, Loader2, CheckCircle2 } from 'lucide-react'
import { api } from '../../lib/api'
import type { Feedback, FeedbackStatus } from '../../types'
import { formatDate } from '../../lib/format'

const CATEGORIES = [
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'workplace', label: 'Workplace' },
  { value: 'team', label: 'Team improvement' },
  { value: 'general', label: 'General feedback' },
]

const STATUS_CHIP: Record<FeedbackStatus, string> = {
  new: 'bg-brand-50 text-brand-700',
  reviewing: 'bg-amber-50 text-amber-700',
  resolved: 'bg-emerald-50 text-emerald-700',
}

export default function FeedbackCard() {
  const [category, setCategory] = useState('suggestion')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [history, setHistory] = useState<Feedback[]>([])

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.feedback())
    } catch {
      setHistory([])
    }
  }, [])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await api.submitFeedback({ category, message: message.trim(), anonymous })
      setMessage('')
      setDone(true)
      setTimeout(() => setDone(false), 4000)
      await loadHistory()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send feedback.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card ring-grad flex flex-col p-5">
      <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-900">
        <MessageSquarePlus size={18} className="text-brand-600" /> Share
        feedback
      </h2>
      <p className="mb-3 text-xs text-slate-500">
        Ideas and suggestions go to HR. Tick “anonymous” and your identity is
        never stored.
      </p>

      {done ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 size={16} /> Thanks! Your feedback was sent to HR.
        </motion.div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <select
            className="input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <textarea
            className="input min-h-[80px] resize-y"
            placeholder="What would you like to share?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Submit anonymously
          </label>
          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !message.trim()}
            className="btn-primary w-full"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            Send feedback
          </button>
        </form>
      )}

      {/* The employee's own submissions + HR status / replies */}
      {history.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Your submissions
          </p>
          <div className="space-y-2">
            {history.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-slate-200/70 bg-white/70 p-3"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className={`chip ${STATUS_CHIP[f.status]}`}>
                    {f.status}
                  </span>
                  <span className="ml-auto text-xs text-slate-400">
                    {formatDate(f.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{f.message}</p>
                {f.hrResponse && (
                  <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    <span className="font-semibold">HR:</span> {f.hrResponse}
                  </p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Anonymous submissions aren’t listed here.
          </p>
        </div>
      )}
    </section>
  )
}
