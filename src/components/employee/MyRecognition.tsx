import { useEffect, useState } from 'react'
import { Award } from 'lucide-react'
import { api } from '../../lib/api'
import type { Recognition } from '../../types'
import { RECOGNITION_META } from '../../lib/celebrate'
import { formatDate } from '../../lib/format'

export default function MyRecognition() {
  const [list, setList] = useState<Recognition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api
      .recognitions(true)
      .then((r) => active && setList(r))
      .catch(() => active && setList([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="card ring-grad p-5">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
        <Award size={18} className="text-amber-500" /> My recognition
      </h2>
      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No recognition yet — keep up the great work! 🌟
        </p>
      ) : (
        <div className="space-y-2.5">
          {list.map((r) => {
            const meta =
              RECOGNITION_META[r.category] || RECOGNITION_META.contribution
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-slate-200/70 bg-white/70 p-3.5"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className={`chip ${meta.chip}`}>
                    {meta.emoji} {meta.label}
                  </span>
                  <span className="ml-auto text-xs text-slate-400">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{r.message}</p>
                <p className="mt-1 text-xs text-slate-400">— {r.givenBy}</p>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
