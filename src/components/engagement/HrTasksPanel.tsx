import { useCallback, useEffect, useState } from 'react'
import {
  ClipboardList,
  Plus,
  Trash2,
  Check,
  RotateCcw,
  Loader2,
} from 'lucide-react'
import { api } from '../../lib/api'
import type { HrTask, TaskPriority } from '../../types'
import { formatDate } from '../../lib/format'
import { todayLocalISO } from '../../lib/celebrate'
import { IntelCard } from '../intelligence/shared'

const PRIORITY_META: Record<TaskPriority, string> = {
  high: 'bg-rose-50 text-rose-600',
  medium: 'bg-amber-50 text-amber-700',
  low: 'bg-slate-100 text-slate-600',
}

export default function HrTasksPanel() {
  const [tasks, setTasks] = useState<HrTask[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [assignee, setAssignee] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTasks(await api.tasks())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    try {
      await api.createTask({
        title: title.trim(),
        assignee: assignee.trim(),
        dueDate: dueDate || undefined,
        priority,
      })
      setTitle('')
      setAssignee('')
      setDueDate('')
      setPriority('medium')
      setOpen(false)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create task.')
    } finally {
      setBusy(false)
    }
  }

  async function toggle(t: HrTask) {
    await api.updateTask(t.id, {
      status: t.status === 'pending' ? 'completed' : 'pending',
    })
    await load()
  }
  async function remove(id: string) {
    await api.deleteTask(id)
    await load()
  }

  const today = todayLocalISO()

  return (
    <IntelCard
      title="HR tasks & reminders"
      subtitle="Follow-ups, verifications and probation checks"
      icon={<ClipboardList size={18} />}
      action={
        <button onClick={() => setOpen((v) => !v)} className="btn-primary">
          <Plus size={16} /> New task
        </button>
      }
    >
      {open && (
        <form
          onSubmit={create}
          className="mb-5 grid gap-2 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 sm:grid-cols-2"
        >
          <input
            className="input sm:col-span-2"
            placeholder="Task title (e.g. Verify Aarav's documents)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="input"
            placeholder="Assignee (HR name)"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
          <input
            type="date"
            className="input"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <select
            className="input"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
          >
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="btn-primary"
          >
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            Add task
          </button>
        </form>
      )}

      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          No tasks yet. Add reminders for document checks, probation reviews and
          follow-ups.
        </p>
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => {
            const overdue =
              t.status === 'pending' && t.dueDate && t.dueDate < today
            return (
              <div
                key={t.id}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  t.status === 'completed'
                    ? 'border-slate-200/60 bg-slate-50/60'
                    : 'border-slate-200/70 bg-white/70'
                }`}
              >
                <button
                  onClick={() => toggle(t)}
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border ${
                    t.status === 'completed'
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-slate-300 text-transparent hover:border-brand-400'
                  }`}
                  title={
                    t.status === 'completed' ? 'Mark pending' : 'Mark complete'
                  }
                >
                  {t.status === 'completed' ? (
                    <Check size={15} />
                  ) : (
                    <RotateCcw size={13} />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate font-medium ${
                      t.status === 'completed'
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {t.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {t.assignee ? `${t.assignee} · ` : ''}
                    {t.dueDate ? `due ${formatDate(t.dueDate)}` : 'no due date'}
                  </p>
                </div>
                {overdue && (
                  <span className="chip bg-rose-50 text-rose-600">Overdue</span>
                )}
                <span className={`chip ${PRIORITY_META[t.priority]}`}>
                  {t.priority}
                </span>
                <button
                  onClick={() => remove(t.id)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete"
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
