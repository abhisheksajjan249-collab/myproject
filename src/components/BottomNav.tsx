import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Megaphone,
  Home,
  UserCircle,
  Menu,
  type LucideIcon,
} from 'lucide-react'
import { useHR } from '../context/HRContext'

type Item = { to: string; label: string; icon: LucideIcon; end?: boolean }

const HR_ITEMS: Item[] = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'People', icon: Users },
  { to: '/leaves', label: 'Leaves', icon: CalendarDays },
  { to: '/announcements', label: 'News', icon: Megaphone },
]
const EMP_ITEMS: Item[] = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/timeoff', label: 'Time off', icon: CalendarDays },
  { to: '/me', label: 'Profile', icon: UserCircle },
]

export default function BottomNav({ onMenu }: { onMenu: () => void }) {
  const { isHR } = useHR()
  const items = isHR ? HR_ITEMS : EMP_ITEMS

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-3 mb-2 flex items-stretch justify-around gap-1 rounded-[26px] border border-white/60 bg-white/80 p-1.5 shadow-[0_12px_40px_-8px_rgba(16,24,40,0.3)] backdrop-blur-xl">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] px-2 py-2 text-[11px] font-semibold"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="bottomnav-active"
                    className="absolute inset-0 rounded-[20px] bg-gradient-to-br from-brand-600 to-accent-500 shadow-glow"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.85 }}
                  className={`relative z-10 ${isActive ? 'text-white' : 'text-slate-500'}`}
                >
                  <item.icon size={20} />
                </motion.span>
                <span
                  className={`relative z-10 ${isActive ? 'text-white' : 'text-slate-500'}`}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}

        {/* More -> opens the full drawer (Departments, Interns, Settings, etc.) */}
        {isHR && (
          <button
            onClick={onMenu}
            className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] px-2 py-2 text-[11px] font-semibold text-slate-500"
          >
            <motion.span whileTap={{ scale: 0.85 }}>
              <Menu size={20} />
            </motion.span>
            More
          </button>
        )}
      </div>
    </nav>
  )
}
