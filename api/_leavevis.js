// Pure leave-visibility rules (no DB) so they can be unit-tested.
//
// HR / super-admin see everything (handled by the caller). An employee should
// only ever receive:
//   • their OWN leave records (all statuses, full detail), and
//   • other people's APPROVED leaves (needed for "who's out today" and the
//     shared leave calendar) — but with the private `reason` removed.
// Other people's pending/rejected requests and reasons are never exposed.
export function visibleLeavesForEmployee(leaves, meId) {
  const out = []
  for (const l of leaves || []) {
    if (l.personId === meId) {
      out.push(l)
    } else if (l.status === 'approved') {
      out.push({ ...l, reason: '' })
    }
  }
  return out
}
