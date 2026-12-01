import { initials } from '../lib/format'

export default function Avatar({
  first,
  last,
  color,
  size = 40,
}: {
  first: string
  last: string
  color: string
  size?: number
}) {
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br ${color} font-bold text-white shadow-sm ring-2 ring-white`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(first, last)}
    </div>
  )
}
