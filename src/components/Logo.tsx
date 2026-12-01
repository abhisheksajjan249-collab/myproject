import { motion } from 'framer-motion'

export default function Logo({
  size = 36,
  showText = true,
  light = false,
}: {
  size?: number
  showText?: boolean
  light?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ rotate: -8, scale: 0.9, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="grid place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-glow"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 64 64"
          width={size * 0.6}
          height={size * 0.6}
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M24 20 L14 32 L24 44" />
          <path d="M40 20 L50 32 L40 44" />
        </svg>
      </motion.div>
      {showText && (
        <div className="leading-tight">
          <span
            className={`block text-[15px] font-extrabold tracking-tight ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            Code Origin
            <span className="bg-gradient-to-r from-brand-400 to-accent-400 bg-clip-text text-transparent">
              .Ai
            </span>
          </span>
          <span
            className={`block text-[10px] font-medium uppercase tracking-[0.2em] ${
              light ? 'text-white/50' : 'text-slate-400'
            }`}
          >
            HR Console
          </span>
        </div>
      )}
    </div>
  )
}
