import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Users, GraduationCap, ArrowUpRight } from 'lucide-react'
import { useHR } from '../context/HRContext'
import { DEPARTMENTS } from '../data/mockData'
import PageHeader from '../components/PageHeader'

const GRADIENTS = [
  'from-brand-600 to-brand-400',
  'from-accent-500 to-sky-400',
  'from-fuchsia-500 to-pink-400',
  'from-emerald-500 to-teal-400',
  'from-amber-500 to-orange-400',
  'from-rose-500 to-red-400',
  'from-violet-500 to-purple-400',
  'from-cyan-500 to-blue-400',
]

export default function Departments() {
  const { people } = useHR()

  const data = useMemo(
    () =>
      DEPARTMENTS.map((name) => {
        const members = people.filter((p) => p.department === name)
        return {
          name,
          total: members.length,
          employees: members.filter((m) => m.role === 'employee').length,
          interns: members.filter((m) => m.role === 'intern').length,
        }
      }),
    [people],
  )

  return (
    <div>
      <PageHeader
        title="Departments"
        subtitle="Teams across Code Origin.Ai and their headcount"
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((d, i) => (
          <motion.div
            key={d.name}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4 }}
            className="card group relative overflow-hidden p-6"
          >
            <div
              className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${
                GRADIENTS[i % GRADIENTS.length]
              } opacity-15 blur-2xl`}
            />
            <div className="flex items-center justify-between">
              <div
                className={`grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br ${
                  GRADIENTS[i % GRADIENTS.length]
                } text-white shadow-lg`}
              >
                <Building2 size={22} />
              </div>
              <span className="text-3xl font-extrabold text-slate-900">
                {d.total}
              </span>
            </div>
            <h3 className="mt-4 font-bold text-slate-900">{d.name}</h3>
            <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <Users size={15} className="text-brand-500" />
                {d.employees} emp
              </span>
              <span className="flex items-center gap-1.5">
                <GraduationCap size={15} className="text-accent-500" />
                {d.interns} interns
              </span>
            </div>
            <Link
              to="/employees"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 opacity-0 transition group-hover:opacity-100"
            >
              View team <ArrowUpRight size={15} />
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
