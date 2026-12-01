import { motion } from 'framer-motion'
import { Megaphone, Info, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react'
import type { Announcement, AnnouncementTone } from '../types'
import { formatDate } from '../lib/format'

const TONE: Record<
  AnnouncementTone,
  { icon: typeof Info; ring: string; chip: string }
> = {
  info: { icon: Info, ring: 'bg-brand-50 text-brand-600', chip: 'from-brand-500 to-accent-500' },
  success: {
    icon: CheckCircle2,
    ring: 'bg-emerald-50 text-emerald-600',
    chip: 'from-emerald-500 to-teal-500',
  },
  warning: {
    icon: AlertTriangle,
    ring: 'bg-amber-50 text-amber-600',
    chip: 'from-amber-500 to-orange-500',
  },
}

export default function AnnouncementList({
  items,
  onRemove,
  emptyLabel = 'No announcements yet.',
}: {
  items: Announcement[]
  onRemove?: (id: string) => void
  emptyLabel?: string
}) {
  if (!items.length) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/60 p-5 text-sm text-slate-500">
        <Megaphone size={18} className="text-slate-400" />
        {emptyLabel}
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {items.map((a, i) => {
        const t = TONE[a.tone]
        return (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="card ring-grad flex items-start gap-4 p-4"
          >
            <div className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${t.ring}`}>
              <t.icon size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900">{a.title}</h3>
                {onRemove && (
                  <button
                    onClick={() => onRemove(a.id)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">{a.body}</p>
              <p className="mt-2 text-xs text-slate-400">
                {a.author} · {formatDate(a.createdAt)}
              </p>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
