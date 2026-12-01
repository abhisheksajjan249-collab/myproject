import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Sparkles,
  HeartHandshake,
  Users,
  GraduationCap,
  Building2,
  CalendarDays,
  Megaphone,
  Home,
  Settings,
  UserCircle,
  X,
} from 'lucide-react'
import { BrandLogo } from './Logo'
import { useHR } from '../context/HRContext'

const hrNav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/intelligence', label: 'AI Intelligence', icon: Sparkles },
  { to: '/engagement', label: 'Engagement', icon: HeartHandshake },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/interns', label: 'Interns', icon: GraduationCap },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/leaves', label: 'Leaves', icon: CalendarDays },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
]

const employeeNav = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/me', label: 'My Profile', icon: UserCircle },
  { to: '/timeoff', label: 'Time off', icon: CalendarDays },
]

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { isHR } = useHR()
  const nav = isHR ? hrNav : employeeNav

  return (
    <>
      {/* mobile backdrop */}
      <div
        className={`fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col overflow-y-auto bg-ink-900 text-slate-300 transition-transform duration-300 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
        }}
      >
        {/* glow accents */}
        <div className="pointer-events-none absolute -left-10 top-10 h-40 w-40 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-20 right-0 h-40 w-40 rounded-full bg-accent-500/20 blur-3xl" />

        <div className="flex items-center justify-between px-5 py-6">
          <div>
            <BrandLogo height={40} plate />
            <p className="mt-2 pl-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
              {isHR ? 'HR Console' : 'Employee Portal'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center self-start rounded-lg text-slate-400 hover:bg-white/5 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="relative flex-1 space-y-1 px-4">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 shadow-glow"
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  <item.icon size={18} className="relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="relative px-4 pb-6">
          {isHR && (
            <NavLink
              to="/settings"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Settings size={18} />
              Settings
            </NavLink>
          )}

          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-white">
              {isHR ? 'Full HR control' : 'Signed in as employee'}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              {isHR
                ? 'Register people, manage logins and track the whole org.'
                : 'You can view your own profile and details here.'}
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
