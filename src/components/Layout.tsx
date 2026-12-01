import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import BottomNav from './BottomNav'
import { useHR } from '../context/HRContext'

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation()
  const { reload } = useHR()

  // Pull fresh data from the server on every page change, so HR sees new
  // leave requests and employees see approval/rejection without re-login.
  useEffect(() => {
    reload().catch(() => {})
  }, [location.pathname, reload])

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-slate-100">
      {/* Ambient 2026 background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 top-[-10%] h-[42rem] w-[42rem] rounded-full bg-brand-400/25 blur-[120px] [animation:aurora_18s_ease-in-out_infinite]" />
        <div className="absolute right-[-15%] top-[20%] h-[36rem] w-[36rem] rounded-full bg-accent-300/25 blur-[120px] [animation:aurora2_22s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-20%] left-[30%] h-[36rem] w-[36rem] rounded-full bg-sky-300/20 blur-[120px] [animation:aurora_26s_ease-in-out_infinite]" />
        <div className="absolute inset-0 bg-grid opacity-70" />
      </div>

      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="lg:pl-72">
        <Topbar onMenu={() => setMenuOpen(true)} query={query} onQuery={setQuery} />

        <main
          className="mx-auto max-w-7xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:pb-8"
          style={{
            paddingLeft: 'max(1rem, env(safe-area-inset-left))',
            paddingRight: 'max(1rem, env(safe-area-inset-right))',
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet context={{ query }} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav onMenu={() => setMenuOpen(true)} />
    </div>
  )
}
