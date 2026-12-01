import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Sparkles, Loader2, AlertTriangle } from "lucide-react";

/** Section shell with a gradient ring, title, icon and optional action. */
export function IntelCard({
  title,
  subtitle,
  icon,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`card ring-grad p-6 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white">
            {icon}
          </span>
          <div>
            <h2 className="font-bold leading-tight text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

/** The AI-written narrative, clearly labelled as AI (vs. the hard numbers). */
export function AiNarrative({
  text,
  error,
  loading,
}: {
  text: string | null;
  error?: string | null;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
        <Loader2 size={15} className="animate-spin" /> Generating AI summary…
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
        <AlertTriangle size={15} className="mt-0.5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }
  if (!text) return null;
  return (
    <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/70 to-white p-4">
      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-600">
        <Sparkles size={12} /> AI summary
      </p>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
        {text}
      </p>
    </div>
  );
}

/** Horizontal distribution bars from a {label: count} map. */
export function Bars({
  data,
  emptyLabel = "No data yet.",
}: {
  data: Record<string, number>;
  emptyLabel?: string;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0)
    return <p className="text-sm text-slate-500">{emptyLabel}</p>;
  const max = Math.max(1, ...entries.map((e) => e[1]));
  return (
    <div className="space-y-3">
      {entries.map(([name, count], i) => (
        <div key={name}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">{name}</span>
            <span className="font-semibold text-slate-900">{count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(count / max) * 100}%` }}
              transition={{
                delay: 0.1 + i * 0.05,
                duration: 0.6,
                ease: "easeOut",
              }}
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A compact labelled metric. */
export function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4">
      <p className="text-2xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}
