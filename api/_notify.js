// Notification helpers. The content builders are pure (unit-tested); the insert
// helper is best-effort and always wrapped in try/catch by callers so a
// notification failure can never break the underlying action (leave approval,
// announcement, etc.).

export const NOTIF_TYPES = [
  'leave_approved',
  'leave_rejected',
  'leave_requested',
  'recognition',
  'announcement',
]

export function leaveDecisionNotification({ status, type, from, to }) {
  const approved = status === 'approved'
  return {
    type: approved ? 'leave_approved' : 'leave_rejected',
    title: approved ? 'Leave approved' : 'Leave request declined',
    body: `${type} leave · ${from} → ${to}`,
    link: '/timeoff',
  }
}

export function leaveRequestNotification({ personName, type, from, to }) {
  return {
    type: 'leave_requested',
    title: 'New leave request',
    body: `${personName} requested ${type} leave (${from} → ${to})`,
    link: '/leaves',
  }
}

export function recognitionNotification({ category, message }) {
  return {
    type: 'recognition',
    title: 'You received recognition 🎉',
    body: `${category}: ${message}`,
    link: '/home',
  }
}

export function announcementNotification({ title }) {
  return {
    type: 'announcement',
    title: 'New announcement',
    body: title,
    link: '/home',
  }
}

let seq = 0
function nextId() {
  seq = (seq + 1) % 100000
  return `N-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`
}

/** Insert one notification per unique recipient. Best-effort (callers catch). */
export async function createNotifications(sql, recipientIds, content) {
  const ids = [...new Set((recipientIds || []).filter(Boolean))]
  for (const rid of ids) {
    await sql`insert into notifications (id, recipient_id, type, title, body, link)
      values (${nextId()}, ${rid}, ${content.type}, ${content.title},
      ${content.body}, ${content.link || ''})`
  }
}

export function toNotification(r) {
  return {
    id: r.id,
    type: r.type,
    title: r.title,
    body: r.body,
    link: r.link || '',
    read: r.read,
    createdAt: r.created_at,
  }
}
