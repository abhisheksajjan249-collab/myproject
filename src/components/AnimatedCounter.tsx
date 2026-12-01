import { animate } from 'framer-motion'
import { useEffect, useState } from 'react'

/**
 * Counts up to `value`. Always animates from 0 so it is resilient to
 * React StrictMode's double-invoked effects in development (which previously
 * left the counter stuck at 0).
 */
export default function AnimatedCounter({
  value,
  duration = 1.1,
}: {
  value: number
  duration?: number
}) {
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    })
    return () => controls.stop()
  }, [value, duration])

  return <>{display.toLocaleString('en-IN')}</>
}
