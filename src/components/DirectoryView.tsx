import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Search, SlidersHorizontal, Users2 } from 'lucide-react'
import type { NewPerson, Role, Status } from '../types'
import { useHR } from '../context/HRContext'
import { DEPARTMENTS } from '../data/mockData'
import { STATUS_META } from '../lib/format'
import PageHeader from './PageHeader'
import PersonCard from './PersonCard'
import Modal from './Modal'
import PersonForm from './PersonForm'
import Toast from './Toast'

export default function DirectoryView({ role }: { role: Role }) {
  const { people, addPerson } = useHR()
  const { query: globalQuery } = useOutletContext<{ query: string }>()
  const [localQuery, setLocalQuery] = useState('')
  const [dept, setDept] = useState<string>('all')
  const [status, setStatus] = useState<string>('all')
  const [pos, setPos] = useState('')
  const [year, setYear] = useState<string>('all')
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState('')

  const query = (globalQuery || localQuery).toLowerCase()

  // Distinct joining years present in this role's directory (newest first).
  const years = useMemo(
    () =>
      [
        ...new Set(
          people
            .filter((p) => p.role === role)
            .map((p) => (p.startDate || '').slice(0, 4))
            .filter(Boolean),
        ),
      ].sort((a, b) => (a < b ? 1 : -1)),
    [people, role],
  )

  const filtered = useMemo(() => {
    const posQ = pos.trim().toLowerCase()
    return people
      .filter((p) => p.role === role)
      .filter((p) => (dept === 'all' ? true : p.department === dept))
      .filter((p) => (status === 'all' ? true : p.status === status))
      .filter((p) =>
        year === 'all' ? true : (p.startDate || '').slice(0, 4) === year,
      )
      .filter((p) =>
        !posQ ? true : (p.position || '').toLowerCase().includes(posQ),
      )
      .filter((p) => {
        if (!query) return true
        return [
          p.firstName,
          p.lastName,
          p.email,
          p.position,
          p.department,
          p.id,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
  }, [people, role, dept, status, year, pos, query])

  const label = role === 'employee' ? 'Employees' : 'Interns'
  const singular = role === 'employee' ? 'employee' : 'intern'

  async function handleSubmit(data: NewPerson) {
    try {
      const p = await addPerson(data)
      setOpen(false)
      setToast(`${p.firstName} ${p.lastName} registered as ${p.id}`)
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Failed to register')
    }
  }

  return (
    <div>
      <PageHeader
        title={label}
        subtitle={`${filtered.length} ${
          filtered.length === 1 ? singular : `${singular}s`
        } in the directory`}
        action={
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setOpen(true)}
            className="btn-primary"
          >
            <Plus size={18} /> Register {singular}
          </motion.button>
        }
      />

      {/* Filters */}
      <div className="card mb-6 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={`Search ${label.toLowerCase()}…`}
            className="input pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            size={16}
            className="hidden text-slate-400 sm:block"
          />
          <select
            value={dept}
            onChange={(e) => setDept(e.target.value)}
            className="input w-auto"
          >
            <option value="all">All departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input w-auto"
          >
            <option value="all">All statuses</option>
            {(Object.keys(STATUS_META) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="input w-auto"
          >
            <option value="all">Any joining year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                Joined {y}
              </option>
            ))}
          </select>
          <input
            value={pos}
            onChange={(e) => setPos(e.target.value)}
            placeholder="Designation…"
            className="input w-auto sm:w-40"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p, i) => (
            <PersonCard key={p.id} person={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="card grid place-items-center gap-3 p-16 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <Users2 size={26} />
          </div>
          <p className="font-semibold text-slate-700">
            No {label.toLowerCase()} found
          </p>
          <p className="max-w-xs text-sm text-slate-500">
            Try adjusting your filters, or register a new {singular} to get
            started.
          </p>
          <button onClick={() => setOpen(true)} className="btn-soft mt-2">
            <Plus size={16} /> Register {singular}
          </button>
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Register new ${singular}`}
        subtitle="Fill in the details below. Fields marked as required must be completed."
      >
        <PersonForm
          role={role}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        />
      </Modal>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
