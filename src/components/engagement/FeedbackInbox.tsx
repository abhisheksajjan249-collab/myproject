import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Loader2, ShieldOff } from 'lucide-react'
import { api } from '../../lib/api'
import type { Feedback, FeedbackStatus } from '../../types'
import { formatDate } from '../../lib/format'
import { IntelCard } from '../intelligence/shared'

const STATUS_CHIP: Record<FeedbackStatus, string> = {
  new: 'bg-brand-50 text-brand-700',
  reviewing: 'bg-amber-50 text-amber-700',
  resolved: 'bg-emerald-50 text-emerald-700',
}
const CATEGORY_LABEL: Record<string, string> = {
  general: 'General',
  workplace: 'Workplace',
  team: 'Team',
  suggestion: 'Suggestion',
}

export default function FeedbackInbox() {
  const [list, setList] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState('')
  const [savedId, setSavedId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setList(await api.feedback())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load feedback.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function setStatus(id: string, status: FeedbackStatus) {
    setError('')
    try {
      await api.updateFeedback(id, { status })
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update status.')
    }
  }

  async function saveResponse(id: string) {
    setError('')
    setSavingId(id)
    try {
      // Save the response text only — status stays whatever HR selected.
      const hrResponse = drafts[id] ?? ''
      await api.updateFeedback(id, { hrResponse })
      await load()
      // keep the draft in sync with what was just saved
      setDrafts((d) => ({ ...d, [id]: hrResponse }))
      setSavedId(id)
      setTimeout(() => setSavedId((cur) => (cur === id ? '' : cur)), 2500)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save response.')
    } finally {
      setSavingId('')
    }
  }

  return (
    <IntelCard
      title="Feedback & suggestions"
      subtitle="Employee voice — anonymous submissions stay anonymous"
      icon={<MessageSquare size={18} />}
    >
      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No feedback yet.
        </p>
      ) : (
        <div className="space-y-3">
          {list.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border border-slate-200/70 bg-white/70 p-4"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">
                  {f.anonymous ? (
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <ShieldOff size={14} /> Anonymous
                    </span>
                  ) : (
                    f.authorName
                  )}
                </span>
                <span className="chip bg-slate-100 text-slate-600">
                  {CATEGORY_LABEL[f.category] || f.category}
                </span>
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
                  <span className="font-semibold">HR response:</span>{' '}
                  {f.hrResponse}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={f.status}
                  onChange={(e) =>
                    setStatus(f.id, e.target.value as FeedbackStatus)
                  }
                  className="input h-9 w-auto py-1"
                >
                  <option value="new">New</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="resolved">Resolved</option>
                </select>
                <input
                  className="input h-9 flex-1 py-1"
                  placeholder="Write a response…"
                  value={drafts[f.id] ?? f.hrResponse ?? ''}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [f.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  onClick={() => saveResponse(f.id)}
                  disabled={savingId === f.id}
                  className="btn-primary h-9"
                >
                  {savingId === f.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : savedId === f.id ? (
                    'Saved ✓'
                  ) : (
                    'Save'
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </IntelCard>
  )
}
