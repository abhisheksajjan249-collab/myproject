import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import AnimatedCounter from './AnimatedCounter'
import TiltCard from './TiltCard'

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
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.08,
        type: 'spring',
        stiffness: 220,
        damping: 22,
      }}
      className="perspist"
    >
      <TiltCard className="card ring-grad overflow-hidden p-5">
        {/* floating gradient orb */}
        <div
          className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${gradient} opacity-25 blur-2xl`}
        />
        <div
          className="relative flex items-start justify-between"
          style={{ transform: 'translateZ(40px)' }}
        >
          <div
            className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-lg`}
          >
            <Icon size={22} />
          </div>
          {delta && (
            <span className="chip bg-emerald-50 text-emerald-600">{delta}</span>
          )}
        </div>
        <p
          className="relative mt-5 text-4xl font-extrabold tracking-tight text-slate-900"
          style={{ transform: 'translateZ(28px)' }}
        >
          <AnimatedCounter value={value} />
        </p>
        <p
          className="relative mt-0.5 text-sm font-medium text-slate-500"
          style={{ transform: 'translateZ(16px)' }}
        >
          {label}
        </p>
      </TiltCard>
    </motion.div>
  )
}
