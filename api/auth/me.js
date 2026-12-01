import { requireAuth } from '../_auth.js'

export default async function handler(req, res) {
  const p = requireAuth(req)
  if (!p) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  res.status(200).json({ user: { id: p.sub, role: p.role, name: p.name } })
}
