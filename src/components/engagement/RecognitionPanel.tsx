import { useCallback, useEffect, useState } from 'react'
import { Award, Trash2, Send, Loader2 } from 'lucide-react'
import { useHR } from '../../context/HRContext'
import { api } from '../../lib/api'
import type { Recognition } from '../../types'
import { RECOGNITION_META } from '../../lib/celebrate'
import { formatDate } from '../../lib/format'
import Avatar from '../Avatar'
import { IntelCard } from '../intelligence/shared'

const CATS = Object.keys(RECOGNITION_META)

export default function RecognitionPanel() {
  const { people, getPerson } = useHR()
  const [list, setList] = useState<Recognition[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [personId, setPersonId] = useState('')
  const [category, setCategory] = useState('contribution')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setList(await api.recognitions())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load recognitions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function give(e: React.FormEvent) {
    e.preventDefault()
    if (!personId || !message.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await api.createRecognition({
        personId,
        category,
        message: message.trim(),
      })
      setMessage('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save recognition.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    try {
      await api.deleteRecognition(id)
      await load()
    } catch {
      /* ignore */
    }
  }

  return (
    <IntelCard
      title="Recognition & appreciation"
      subtitle="Celebrate great work — shown on the employee's profile"
      icon={<Award size={18} />}
    >
      <form onSubmit={give} className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="grid gap-2 sm:grid-cols-3">
          <select
            className="input"
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
          >
            <option value="">Select person…</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATS.map((c) => (
              <option key={c} value={c}>
                {RECOGNITION_META[c].label}
              </option>
            ))}
          </select>
          <input
            className="input"
            placeholder="Why are you recognizing them?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={busy || !personId || !message.trim()}
          className="btn-primary"
        >
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
          Recognize
        </button>
      </form>

      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No recognition yet. Be the first to appreciate a teammate!
        </p>
      ) : (
        <div className="space-y-2.5">
          {list.map((r) => {
            const p = getPerson(r.personId)
            const meta =
              RECOGNITION_META[r.category] || RECOGNITION_META.contribution
            return (
              <div
                key={r.id}
                className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3.5"
              >
                {p ? (
                  <Avatar
                    first={p.firstName}
                    last={p.lastName}
                    color={p.avatarColor}
                    size={40}
                  />
                ) : (
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-lg">
                    {meta.emoji}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {p ? `${p.firstName} ${p.lastName}` : r.personId}
                    </span>
                    <span className={`chip ${meta.chip}`}>
                      {meta.emoji} {meta.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{r.message}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    by {r.givenBy} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <button
                  onClick={() => remove(r.id)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </IntelCard>
  )
}
