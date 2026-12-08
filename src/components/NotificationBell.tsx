import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  Megaphone,
  Trash2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api } from '../lib/api'
import type { AppNotification, NotificationType } from '../types'
import { formatDate } from '../lib/format'

const META: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  leave_approved: {
    icon: CheckCircle2,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  leave_rejected: { icon: XCircle, tone: 'bg-rose-50 text-rose-600' },
  leave_requested: { icon: Clock, tone: 'bg-amber-50 text-amber-600' },
  recognition: { icon: Award, tone: 'bg-brand-50 text-brand-600' },
  announcement: { icon: Megaphone, tone: 'bg-sky-50 text-sky-600' },
}

export default function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const r = await api.notifications()
      setItems(r.items)
      setUnread(r.unread)
    } catch {
      /* ignore transient errors */
    }
  }, [])

  // Initial load + light polling so new events show without a refresh.
  useEffect(() => {
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && unread > 0) {
      setUnread(0)
      setItems((list) => list.map((n) => ({ ...n, read: true })))
      try {
        await api.markNotificationsRead()
      } catch {
        /* ignore */
      }
    }
  }

  async function clearAll() {
    setItems([])
    setUnread(0)
    try {
      await api.clearNotifications()
    } catch {
      /* ignore */
    }
  }

  function openItem(n: AppNotification) {
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={toggle}
        aria-label="Notifications"
        className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="font-bold text-slate-900">Notifications</p>
              {items.length > 0 && (
                <button
                  onClick={clearAll}
                  className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600"
                  title="Clear all"
                >
                  <Trash2 size={13} /> Clear
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto">
              {items.length ? (
                items.map((n) => {
                  const m = META[n.type] || META.announcement
                  return (
                    <button
                      key={n.id}
                      onClick={() => openItem(n)}
                      className={`flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left last:border-0 transition hover:bg-slate-50 ${
                        n.read ? '' : 'bg-brand-50/30'
                      }`}
                    >
                      <div
                        className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${m.tone}`}
                      >
                        <m.icon size={17} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800">
                          {n.title}
                        </p>
                        <p className="truncate text-sm text-slate-500">
                          {n.body}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {formatDate(n.createdAt)}
                        </p>
                      </div>
                      {!n.read && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-500" />
                      )}
                    </button>
                  )
                })
              ) : (
                <p className="px-4 py-10 text-center text-sm text-slate-400">
                  You're all caught up 🎉
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
