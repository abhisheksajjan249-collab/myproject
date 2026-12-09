// Single dispatcher for the newer enterprise HR modules, routed by
// ?resource=... so the project stays within Vercel's serverless-function limit.
// Each resource enforces its own authorization. Current resources:
//   • leave-balances  — GET (own / HR any), POST entitlement (HR)
//   • holidays        — GET (all), POST/DELETE (HR)
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { computeMonthlyBalance } from './_leavebalance.js'
import {
  validateUpload,
  buildPathname,
  pickDocCategory,
  toDocument,
} from './_documents.js'
import { toNotification } from './_notify.js'

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || undefined

// Generate a time-limited read URL for a private blob. Isolated + defensive so
// a missing/renamed SDK export can never crash the module (Module 1 etc. keep
// working); only this read path is affected until verified on a Vercel deploy.
// Read a private blob's bytes server-side using the read-write token, then the
// caller streams them back through our authenticated endpoint. This avoids any
// version-specific signing SDK export — just an authenticated fetch.
// Read a private blob by pathname via the SDK's get(pathname, { access:
// 'private' }) and stream it back through our authenticated endpoint. Returns
// true on success; writes the error response and returns false otherwise.
async function streamPrivateBlob(res, pathname, { filename } = {}) {
  if (!pathname) {
    res.status(404).json({ error: 'Not found' })
    return false
  }
  let get
  try {
    ;({ get } = await import('@vercel/blob'))
  } catch {
    res.status(503).json({ error: 'File storage is not available.' })
    return false
  }
  const result = await get(pathname, { access: 'private', token: BLOB_TOKEN })
  if (!result || result.statusCode !== 200) {
    res.status(404).json({ error: 'Not found' })
    return false
  }
  const bytes = Buffer.from(await new Response(result.stream).arrayBuffer())
  res.setHeader(
    'content-type',
    result.blob?.contentType || 'application/octet-stream',
  )
  res.setHeader('cache-control', 'private, no-cache')
  res.setHeader('x-content-type-options', 'nosniff')
  if (filename) {
    res.setHeader(
      'content-disposition',
      `inline; filename="${filename.replace(/"/g, '')}"`,
    )
  }
  res.statusCode = 200
  res.end(bytes)
  return true
}

// ── leave-balances (monthly, role-based; no carry-forward) ──────────────────
function currentMonthKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

async function leaveBalances(req, res, auth) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'
  // Employees can only read their own balance; HR may pass any personId.
  const personId = isStaff ? req.query?.personId || auth.sub : auth.sub
  const mKey = /^\d{4}-\d{2}$/.test(req.query?.month || '')
    ? req.query.month
    : currentMonthKey()

  const [people, leaveRows] = await Promise.all([
    sql`select role from people where id = ${personId}`,
    sql`select type, from_date, to_date, status, day_portion
        from leaves where person_id = ${personId}`,
  ])
  const role = people[0]?.role || 'employee'
  const leaves = leaveRows.map((r) => ({
    type: r.type,
    from: toISODate(r.from_date),
    to: toISODate(r.to_date),
    status: r.status,
    dayPortion: r.day_portion || 'full',
  }))

  res.status(200).json({
    personId,
    ...computeMonthlyBalance(role, leaves, mKey),
  })
}

// ── holidays ────────────────────────────────────────────────────────────────
function toHoliday(r) {
  return { id: r.id, date: toISODate(r.holiday_date), name: r.name }
}

async function holidays(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'GET') {
    const year = parseInt(req.query?.year, 10)
    const rows = year
      ? await sql`select * from holidays
          where extract(year from holiday_date) = ${year} order by holiday_date asc`
      : await sql`select * from holidays order by holiday_date asc`
    res.status(200).json(rows.map(toHoliday))
    return
  }

  if (!isStaff) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }

  if (req.method === 'POST') {
    const b = readBody(req)
    if (!b.date || !b.name) {
      res.status(400).json({ error: 'date and name are required.' })
      return
    }
    const id = 'H-' + Date.now()
    const rows = await sql`insert into holidays (id, holiday_date, name)
      values (${id}, ${b.date}, ${String(b.name).slice(0, 120)}) returning *`
    res.status(201).json(toHoliday(rows[0]))
    return
  }

  if (req.method === 'DELETE') {
    const id = req.query?.id
    if (!id) {
      res.status(400).json({ error: 'id is required' })
      return
    }
    await sql`delete from holidays where id = ${id}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}

// ── blob-upload: issues a scoped, time-limited client-upload token ──────────
// The @vercel/blob/client `upload()` call hits this route WITHOUT our session
// header, so we authenticate via the signed token passed in clientPayload.
// Read the raw request bytes (binary upload). The dev bridge stashes them on
// req.rawBody; on Vercel we read the stream directly.
async function getRawBody(req) {
  if (req.rawBody) return req.rawBody
  if (Buffer.isBuffer(req.body)) return req.body
  if (typeof req.body === 'string') return Buffer.from(req.body)
  const chunks = []
  for await (const c of req) chunks.push(c)
  return Buffer.concat(chunks)
}

// ── upload: server-side upload to Vercel Blob (no client token dance) ───────
// The browser POSTs the raw file bytes to this authenticated route; we validate
// and store them with put(). Documents are HR-only; a photo is self-or-HR.
async function uploadHandler(req, res, auth) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'
  const kind = req.query?.kind === 'photo' ? 'photo' : 'document'
  const personId = req.query?.personId || auth.sub

  if (kind === 'document' && !isStaff) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }
  if (kind === 'photo' && !isStaff && personId !== auth.sub) {
    res.status(403).json({ error: 'You can only set your own photo.' })
    return
  }

  const contentType = (req.headers['content-type'] || '').split(';')[0].trim()
  const buf = await getRawBody(req)
  const check = validateUpload({ kind, contentType, size: buf.length })
  if (!check.ok) {
    res.status(400).json({ error: check.error })
    return
  }

  const filename = req.query?.filename || (kind === 'photo' ? 'photo' : 'file')
  const pathname = buildPathname({ kind, personId, filename })

  let put
  try {
    ;({ put } = await import('@vercel/blob'))
  } catch {
    res.status(503).json({ error: 'File storage is not available.' })
    return
  }
  let blob
  try {
    blob = await put(pathname, buf, {
      access: 'private', // private store; reads go through get() by pathname
      token: BLOB_TOKEN,
      contentType,
      addRandomSuffix: true,
    })
  } catch (e) {
    res.status(502).json({ error: `Blob upload failed: ${e?.message || e}` })
    return
  }

  if (kind === 'photo') {
    await sql`update people set photo_url = ${blob.url}, photo_pathname = ${blob.pathname} where id = ${personId}`
    res.status(200).json({ ok: true })
    return
  }

  const id = 'D-' + Date.now()
  const rows = await sql`insert into documents
    (id, person_id, category, filename, pathname, url, content_type, size, uploaded_by)
    values (${id}, ${personId}, ${pickDocCategory(req.query?.category)},
    ${String(filename).slice(0, 200)}, ${blob.pathname}, ${blob.url},
    ${contentType}, ${buf.length}, ${auth.sub}) returning *`
  res.status(201).json(toDocument(rows[0]))
}

// ── documents: metadata CRUD (bytes live in Blob) ───────────────────────────
async function documents(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'GET') {
    // HR may list anyone's (optionally filtered); employees see only their own.
    const rows = isStaff
      ? req.query?.personId
        ? await sql`select * from documents where person_id = ${req.query.personId} order by created_at desc`
        : await sql`select * from documents order by created_at desc`
      : await sql`select * from documents where person_id = ${auth.sub} order by created_at desc`
    res.status(200).json(rows.map(toDocument))
    return
  }

  // Creating/removing documents is HR-only.
  if (!isStaff) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }

  if (req.method === 'POST') {
    const b = readBody(req)
    if (!b.personId || !b.filename || !b.pathname || !b.url) {
      res
        .status(400)
        .json({ error: 'personId, filename, pathname and url are required.' })
      return
    }
    const v = validateUpload({
      kind: 'document',
      contentType: b.contentType || '',
      size: Number(b.size) || 0,
    })
    if (!v.ok) {
      res.status(400).json({ error: v.error })
      return
    }
    const id = 'D-' + Date.now()
    const rows = await sql`insert into documents
      (id, person_id, category, filename, pathname, url, content_type, size, uploaded_by)
      values (${id}, ${b.personId}, ${pickDocCategory(b.category)}, ${String(b.filename).slice(0, 200)},
      ${b.pathname}, ${b.url}, ${b.contentType || ''}, ${Number(b.size) || 0}, ${auth.sub}) returning *`
    res.status(201).json(toDocument(rows[0]))
    return
  }

  if (req.method === 'DELETE') {
    const id = req.query?.id
    if (!id) {
      res.status(400).json({ error: 'id is required' })
      return
    }
    const rows = await sql`select url from documents where id = ${id}`
    if (rows[0]?.url) {
      try {
        const { del } = await import('@vercel/blob')
        await del(rows[0].url, { token: BLOB_TOKEN })
      } catch {
        /* best-effort blob delete; still remove the row */
      }
    }
    await sql`delete from documents where id = ${id}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}

// ── notifications: per-user notification center ─────────────────────────────
async function notifications(req, res, auth) {
  if (req.method === 'GET') {
    const rows = await sql`select * from notifications
      where recipient_id = ${auth.sub} order by created_at desc limit 50`
    const [{ count }] = await sql`select count(*)::int as count
      from notifications where recipient_id = ${auth.sub} and read = false`
    res.status(200).json({ items: rows.map(toNotification), unread: count })
    return
  }
  if (req.method === 'PATCH') {
    // mark all (?all=1) or one (?id=) as read — only the user's own rows
    if (req.query?.id) {
      await sql`update notifications set read = true
        where id = ${req.query.id} and recipient_id = ${auth.sub}`
    } else {
      await sql`update notifications set read = true where recipient_id = ${auth.sub}`
    }
    res.status(200).json({ ok: true })
    return
  }
  if (req.method === 'DELETE') {
    await sql`delete from notifications where recipient_id = ${auth.sub}`
    res.status(200).json({ ok: true })
    return
  }
  res.status(405).json({ error: 'Method not allowed' })
}

// ── document-file: stream a document's bytes (authenticated) ────────────────
async function documentFile(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'
  const id = req.query?.id
  if (!id) {
    res.status(400).json({ error: 'id is required' })
    return
  }
  const rows = await sql`select person_id, pathname, filename
    from documents where id = ${id}`
  const doc = rows[0]
  if (!doc) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (!isStaff && doc.person_id !== auth.sub) {
    res.status(403).json({ error: 'You can only access your own documents.' })
    return
  }
  await streamPrivateBlob(res, doc.pathname, { filename: doc.filename })
}

// ── photo-file: stream a person's profile photo (any signed-in user) ────────
async function photoFile(req, res, auth) {
  const personId = req.query?.personId || auth.sub
  const rows =
    await sql`select photo_pathname from people where id = ${personId}`
  const pathname = rows[0]?.photo_pathname || null
  if (!pathname) {
    res.status(404).json({ error: 'No photo' })
    return
  }
  await streamPrivateBlob(res, pathname)
}

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  const resource = req.query?.resource
  try {
    await ensureSchema()

    const auth = requireAuth(req)
    if (!auth) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    if (resource === 'leave-balances')
      return await leaveBalances(req, res, auth)
    if (resource === 'holidays') return await holidays(req, res, auth)
    if (resource === 'upload') return await uploadHandler(req, res, auth)
    if (resource === 'documents') return await documents(req, res, auth)
    if (resource === 'document-file') return await documentFile(req, res, auth)
    if (resource === 'photo-file') return await photoFile(req, res, auth)
    if (resource === 'notifications') return await notifications(req, res, auth)
    res.status(404).json({ error: 'Unknown resource' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
