import type { Status } from '../types'
import { STATUS_META } from '../lib/format'

export default function StatusBadge({ status }: { status: Status }) {
  const meta = STATUS_META[status]
  return (
    <span className={`chip ${meta.chip}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  )
}
