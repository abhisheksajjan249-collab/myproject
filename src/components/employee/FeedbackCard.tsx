import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquarePlus, Loader2, CheckCircle2 } from 'lucide-react'
import { api } from '../../lib/api'

const CATEGORIES = [
  { value: 'suggestion', label: 'Suggestion' },
  { value: 'workplace', label: 'Workplace' },
  { value: 'team', label: 'Team improvement' },
  { value: 'general', label: 'General feedback' },
]

export default function FeedbackCard() {
  const [category, setCategory] = useState('suggestion')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to send feedback.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card ring-grad p-5">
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
    </section>
  )
}
