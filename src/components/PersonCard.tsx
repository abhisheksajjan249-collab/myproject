import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Briefcase, Mail, MapPin, ArrowUpRight } from 'lucide-react'
import type { Person } from '../types'
import Avatar from './Avatar'
import StatusBadge from './StatusBadge'
import TiltCard from './TiltCard'
import { tenure } from '../lib/format'

export default function PersonCard({
  person,
  index = 0,
}: {
  person: Person
  index?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index * 0.05, 0.4),
        type: 'spring',
        stiffness: 240,
        damping: 24,
      }}
      className="perspist"
    >
      <TiltCard intensity={6} className="card overflow-hidden">
        <Link to={`/people/${person.id}`} className="block">
          <div className="relative h-20 overflow-hidden bg-gradient-to-r from-brand-600 via-brand-500 to-accent-400">
            <div className="absolute inset-0 bg-grid-dark bg-[length:16px_16px] opacity-40" />
            <div
              className="absolute left-5 top-9"
              style={{ transform: 'translateZ(55px)' }}
            >
              <Avatar
                first={person.firstName}
                last={person.lastName}
                color={person.avatarColor}
                size={60}
              />
            </div>
            <span className="absolute right-3 top-3 rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
              {person.id}
            </span>
          </div>

          <div
            className="px-5 pb-5 pt-10"
            style={{ transform: 'translateZ(30px)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1 font-bold text-slate-900">
                  {person.firstName} {person.lastName}
                  <ArrowUpRight
                    size={15}
                    className="text-slate-300 transition group-hover:text-brand-500"
                  />
                </h3>
                <p className="text-sm text-slate-500">{person.position}</p>
              </div>
              <StatusBadge status={person.status} />
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <Briefcase size={14} className="text-slate-400" />
                {person.department}
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-slate-400" />
                {person.location}
              </div>
              <div className="flex items-center gap-2 truncate">
                <Mail size={14} className="shrink-0 text-slate-400" />
                <span className="truncate">{person.email}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span
                className={`chip ${
                  person.role === 'employee'
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-sky-50 text-sky-600'
                }`}
              >
                {person.role === 'employee' ? 'Employee' : 'Intern'}
              </span>
              <span className="text-slate-400">
                {tenure(person.startDate)} tenure
              </span>
            </div>
          </div>
        </Link>
      </TiltCard>
    </motion.div>
  )
}
