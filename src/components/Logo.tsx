import { motion } from 'framer-motion'
import { useId } from 'react'

/**
 * CodeOrigin.AI brand mark — an original vector recreation of the logo:
 * an amber angular "C" bracket paired with a dark circuit "C" with nodes.
 * On dark surfaces (light=true) the circuit tone flips to white so it stays visible.
 */
export function BrandMark({
  size = 40,
  light = false,
}: {
  size?: number
  light?: boolean
}) {
  const id = useId().replace(/[:]/g, '')
  const dark = light ? '#ffffff' : '#16213a'
  return (
    <svg
      width={size}
      height={size * (104 / 136)}
      viewBox="0 0 136 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="CodeOrigin.AI"
    >
      <defs>
        <linearGradient id={`amber-${id}`} x1="10" y1="12" x2="70" y2="92" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F9C513" />
          <stop offset="0.55" stopColor="#F79A1B" />
          <stop offset="1" stopColor="#F15A22" />
        </linearGradient>
      </defs>

      {/* Amber angular C */}
      <path
        d="M72 13 L33 13 L11 52 L33 91 L72 91"
        stroke={`url(#amber-${id})`}
        strokeWidth="22"
        strokeLinejoin="miter"
        strokeLinecap="butt"
      />

      {/* Dark circuit C */}
      <path
        d="M112 25 A34 34 0 1 0 112 79"
        stroke={dark}
        strokeWidth="15"
        strokeLinecap="round"
      />

      {/* Circuit traces + nodes */}
      <g stroke={dark} strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M80 38 V66" />
        <path d="M80 38 H104 V27" />
        <path d="M80 52 H120" />
        <path d="M80 66 H104 V77" />
      </g>
      <g stroke={dark} strokeWidth="4" fill={light ? '#16213a' : '#ffffff'}>
        <circle cx="104" cy="22" r="5.5" />
        <circle cx="126" cy="52" r="5.5" />
        <circle cx="104" cy="82" r="5.5" />
      </g>
      <circle cx="92" cy="52" r="3.4" fill={dark} />
    </svg>
  )
}

/**
 * The official CodeOrigin.AI logo lockup (public/logo-latest.jpg).
 * On dark surfaces pass `plate` to sit it on a clean white badge so the
 * white-background artwork reads correctly.
 */
export function BrandLogo({
  height = 40,
  plate = false,
  className = '',
}: {
  height?: number
  plate?: boolean
  className?: string
}) {
  const img = (
    <img
      src="/logo-latest.jpg"
      alt="CodeOrigin.AI"
      style={{ height }}
      className={`w-auto select-none object-contain ${className}`}
      draggable={false}
    />
  )
  if (!plate) return img
  return (
    <div className="inline-flex items-center rounded-xl bg-white px-3 py-2 shadow-sm ring-1 ring-black/5">
      {img}
    </div>
  )
}

export default function Logo({
  size = 38,
  showText = true,
  light = false,
  showTagline = true,
}: {
  size?: number
  showText?: boolean
  light?: boolean
  showTagline?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ rotate: -8, scale: 0.9, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="shrink-0"
      >
        <BrandMark size={size} light={light} />
      </motion.div>
      {showText && (
        <div className="leading-tight">
          <span
            className={`block text-[15px] font-extrabold tracking-tight ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            <span className="bg-gradient-to-br from-accent-400 to-brand-600 bg-clip-text text-transparent">
              Code
            </span>
            Origin
            <span className="text-brand-500">.</span>
            AI
          </span>
          {showTagline && (
            <span
              className={`block text-[10px] font-medium uppercase tracking-[0.2em] ${
                light ? 'text-white/50' : 'text-slate-400'
              }`}
            >
              HR Console
            </span>
          )}
        </div>
      )}
    </div>
  )
}
