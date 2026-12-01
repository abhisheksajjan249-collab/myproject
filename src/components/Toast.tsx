import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { useEffect } from 'react'

export default function Toast({
  message,
  onDone,
  duration = 3200,
}: {
  message: string
  onDone: () => void
  duration?: number
}) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, duration)
    return () => clearTimeout(t)
  }, [message, duration, onDone])

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink-900 px-5 py-3.5 text-sm font-medium text-white shadow-glow"
        >
          <CheckCircle2 size={18} className="text-emerald-400" />
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
