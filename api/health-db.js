// GET /api/health-db — proves the Neon connection works end to end.
// Open it in a browser after `neon deploy` + redeploy:
//   { "ok": true, "now": "...", "tables": ["announcements","leaves","people"] }
import { sql, hasDb } from './_db.js'

export default async function handler(req, res) {
  if (!hasDb) {
    res
      .status(503)
      .json({ ok: false, error: 'DATABASE_URL is not set in this environment.' })
    return
  }
  try {
    const [{ now }] = await sql`select now() as now`
    const tables = await sql`
      select table_name from information_schema.tables
      where table_schema = 'public'
      order by table_name
    `
    res.status(200).json({
      ok: true,
      now,
      tables: tables.map((t) => t.table_name),
    })
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e?.message || e) })
  }
}
