import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import AnimatedCounter from './AnimatedCounter'

export default function StatCard({
  label,
  value,
  icon: Icon,
  gradient,
  delta,
  index = 0,
}: {
  label: string
  value: number
  icon: LucideIcon
  gradient: string
  delta?: string
  index?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, type: 'spring', stiffness: 220, damping: 22 }}
      whileHover={{ y: -4 }}
      className="card relative overflow-hidden p-5"
    >
      <div
        className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${gradient} opacity-20 blur-2xl`}
      />
      <div className="flex items-start justify-between">
        <div
          className={`grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-lg`}
        >
          <Icon size={22} />
        </div>
        {delta && (
          <span className="chip bg-emerald-50 text-emerald-600">{delta}</span>
        )}
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
        <AnimatedCounter value={value} />
      </p>
      <p className="mt-0.5 text-sm font-medium text-slate-500">{label}</p>
    </motion.div>
  )
}
