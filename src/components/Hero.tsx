import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export default function Hero({
  title,
  subtitle,
  children,
}: {
  title: ReactNode
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 p-6 text-white shadow-glow sm:p-8"
    >
      <div className="absolute inset-0 bg-grid-dark bg-[length:22px_22px] opacity-30" />
      <motion.div
        className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/20 blur-3xl"
        animate={{ y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-accent-300/30 blur-3xl"
        animate={{ y: [0, -16, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-white/80">{subtitle}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </motion.div>
  )
}
