import { useState } from 'react'
import { Menu, Search, LogOut, Sparkles } from 'lucide-react'
import { useHR } from '../context/HRContext'
import NotificationBell from './NotificationBell'
import AIAssistant from './AIAssistant'

export default function Topbar({
  onMenu,
  query,
  onQuery,
}: {
  onMenu: () => void
  query: string
  onQuery: (v: string) => void
}) {
  const { session, isHR, logout } = useHR()
  const [aiOpen, setAiOpen] = useState(false)
  const name = session?.name ?? 'User'
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <>
    <header
      className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl sm:px-6"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      <button
        onClick={onMenu}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {isHR ? (
        <div className="relative hidden flex-1 sm:block">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search people, departments, roles…"
            className="input max-w-md pl-10"
          />
        </div>
      ) : (
        <div className="hidden flex-1 sm:block" />
      )}

      <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
        <button
          onClick={() => setAiOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 px-3 py-2 text-sm font-semibold text-white shadow-glow transition active:scale-95"
          title="Ask the AI assistant"
        >
          <Sparkles size={16} />
          <span className="hidden sm:inline">Ask AI</span>
        </button>

        <NotificationBell />

        <div className="mx-1 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-accent-500 text-sm font-bold uppercase text-white">
            {initials}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold text-slate-800">{name}</p>
            <p className="text-[11px] text-slate-400">
              {isHR ? 'HR Administrator' : 'Team member'}
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          title="Sign out"
          className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
    <AIAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  )
}
