import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  leaveDecisionNotification,
  leaveRequestNotification,
  recognitionNotification,
  announcementNotification,
  createNotifications,
  NOTIF_TYPES,
} from '../../api/_notify.js'

test('leaveDecisionNotification reflects approved vs rejected', () => {
  const ok = leaveDecisionNotification({
    status: 'approved',
    type: 'casual',
    from: '2026-12-02',
    to: '2026-12-03',
  })
  assert.equal(ok.type, 'leave_approved')
  assert.match(ok.title, /approved/i)
  assert.match(ok.body, /casual/)
  assert.equal(ok.link, '/timeoff')

  const no = leaveDecisionNotification({
    status: 'rejected',
    type: 'sick',
    from: '2026-12-02',
    to: '2026-12-02',
  })
  assert.equal(no.type, 'leave_rejected')
  assert.match(no.title, /declined/i)
})

test('leaveRequestNotification targets HR and names the person', () => {
  const n = leaveRequestNotification({
    personName: 'Aarav S',
    type: 'vacation',
    from: '2026-12-10',
    to: '2026-12-12',
  })
  assert.equal(n.type, 'leave_requested')
  assert.match(n.body, /Aarav S/)
  assert.equal(n.link, '/leaves')
})

test('recognition + announcement builders', () => {
  const r = recognitionNotification({
    category: 'teamwork',
    message: 'Great job',
  })
  assert.equal(r.type, 'recognition')
  assert.match(r.body, /teamwork/)
  const a = announcementNotification({ title: 'Office closed Monday' })
  assert.equal(a.type, 'announcement')
  assert.equal(a.body, 'Office closed Monday')
})

test('all builder types are in the allow-list', () => {
  for (const b of [
    leaveDecisionNotification({
      status: 'approved',
      type: 'casual',
      from: 'a',
      to: 'b',
    }),
    leaveRequestNotification({
      personName: 'x',
      type: 'casual',
      from: 'a',
      to: 'b',
    }),
    recognitionNotification({ category: 'x', message: 'y' }),
    announcementNotification({ title: 't' }),
  ]) {
    assert.ok(NOTIF_TYPES.includes(b.type), `${b.type} is known`)
  }
})

test('createNotifications inserts one row per unique recipient', async () => {
  const inserts = []
  // minimal fake tagged-template sql that records the bound values
  const sql = (strings, ...values) => {
    inserts.push(values)
    return Promise.resolve([])
  }
  await createNotifications(sql, ['E-1', 'E-2', 'E-1', '', null], {
    type: 'announcement',
    title: 'New announcement',
    body: 'Hello',
    link: '/home',
  })
  // E-1 deduped, empty/null dropped → 2 inserts
  assert.equal(inserts.length, 2)
  // recipient id is the 2nd bound value (after the generated id)
  assert.deepEqual(inserts.map((v) => v[1]).sort(), ['E-1', 'E-2'])
})
