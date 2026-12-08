// Single dispatcher for the newer enterprise HR modules, routed by
// ?resource=... so the project stays within Vercel's serverless-function limit.
// Each resource enforces its own authorization. Current resources:
//   • leave-balances  — GET (own / HR any), POST entitlement (HR)
//   • holidays        — GET (all), POST/DELETE (HR)
import { sql, hasDb } from './_db.js'
import {
  requireAuth,
  verifyToken,
  ensureSchema,
  readBody,
  toISODate,
} from './_auth.js'
import { computeBalances } from './_leavebalance.js'
import {
  validateUpload,
  allowedTypes,
  maxBytes,
  pickDocCategory,
  toDocument,
} from './_documents.js'

function currentYear() {
  return new Date().getFullYear()
}

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || undefined

// Generate a time-limited read URL for a private blob. Isolated + defensive so
// a missing/renamed SDK export can never crash the module (Module 1 etc. keep
// working); only this read path is affected until verified on a Vercel deploy.
// VERIFY ON DEPLOY: confirm the signing export for your @vercel/blob version.
async function signedReadUrl(blobUrl) {
  if (!blobUrl) return null
  try {
    const blob = await import('@vercel/blob')
    if (typeof blob.getDownloadUrl === 'function') {
      return await blob.getDownloadUrl(blobUrl, { token: BLOB_TOKEN })
    }
    if (typeof blob.generateSignedUrl === 'function') {
      return await blob.generateSignedUrl(blobUrl, { token: BLOB_TOKEN })
    }
  } catch {
    /* fall through */
  }
  // Fallback (works for public stores; for a private store replace with the
  // signed-URL call your installed SDK version exposes).
  return blobUrl
}

// ── leave-balances ──────────────────────────────────────────────────────────
async function leaveBalances(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'GET') {
    // Employees can only read their own balance; HR may pass any personId.
    const personId = isStaff ? req.query?.personId || auth.sub : auth.sub
    const year = parseInt(req.query?.year, 10) || currentYear()
    const [leaveRows, balanceRows] = await Promise.all([
      sql`select type, from_date, to_date, status from leaves where person_id = ${personId}`,
      sql`select type, entitled from leave_balances where person_id = ${personId} and year = ${year}`,
    ])
    const leaves = leaveRows.map((r) => ({
      type: r.type,
      from: toISODate(r.from_date),
      to: toISODate(r.to_date),
      status: r.status,
    }))
    const entitlements = {}
    for (const b of balanceRows) entitlements[b.type] = b.entitled
    res.status(200).json({
      personId,
      year,
      balances: computeBalances(leaves, year, entitlements),
    })
    return
  }

  // Setting an entitlement is HR-only.
  if (req.method === 'POST') {
    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }
    const b = readBody(req)
    const year = parseInt(b.year, 10) || currentYear()
    const entitled = parseInt(b.entitled, 10)
    if (!b.personId || !b.type || !Number.isFinite(entitled) || entitled < 0) {
      res.status(400).json({
        error: 'personId, type and a non-negative entitled are required.',
      })
      return
    }
    const id = `LB-${b.personId}-${year}-${b.type}`
    await sql`insert into leave_balances (id, person_id, year, type, entitled)
      values (${id}, ${b.personId}, ${year}, ${b.type}, ${entitled})
      on conflict (person_id, year, type) do update set entitled = ${entitled}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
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
async function blobUpload(req, res) {
  let handleUpload
  try {
    ;({ handleUpload } = await import('@vercel/blob/client'))
  } catch {
    res.status(503).json({ error: 'File storage is not available.' })
    return
  }
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      token: BLOB_TOKEN,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const p = JSON.parse(clientPayload || '{}')
        const a = verifyToken(p.token)
        if (!a) throw new Error('Unauthorized')
        const isStaff = a.role === 'hr' || a.role === 'super_admin'
        const kind = p.kind === 'photo' ? 'photo' : 'document'
        // Documents are HR-managed; a photo may only be set by its owner or HR.
        if (kind === 'document' && !isStaff)
          throw new Error('HR access required.')
        if (kind === 'photo' && !isStaff && p.personId !== a.sub)
          throw new Error('You can only set your own photo.')
        return {
          allowedContentTypes: allowedTypes(kind),
          maximumSizeInBytes: maxBytes(kind),
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            kind,
            personId: p.personId,
            by: a.sub,
          }),
        }
      },
      onUploadCompleted: async () => {
        // Metadata is persisted by the client after upload() resolves (the
        // webhook can't reach localhost in dev), so nothing to do here.
      },
    })
    res.status(200).json(json)
  } catch (e) {
    res.status(400).json({ error: String(e?.message || e) })
  }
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

// ── document-url: signed read URL for one document ──────────────────────────
async function documentUrl(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'
  const id = req.query?.id
  if (!id) {
    res.status(400).json({ error: 'id is required' })
    return
  }
  const rows = await sql`select person_id, url from documents where id = ${id}`
  const doc = rows[0]
  if (!doc) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (!isStaff && doc.person_id !== auth.sub) {
    res.status(403).json({ error: 'You can only access your own documents.' })
    return
  }
  res.status(200).json({ url: await signedReadUrl(doc.url) })
}

// ── photo: set / read an employee profile photo ─────────────────────────────
async function photo(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'POST') {
    const b = readBody(req)
    const personId = isStaff ? b.personId || auth.sub : auth.sub
    if (!isStaff && personId !== auth.sub) {
      res.status(403).json({ error: 'You can only set your own photo.' })
      return
    }
    if (!b.url || !b.pathname) {
      res.status(400).json({ error: 'url and pathname are required.' })
      return
    }
    const v = validateUpload({
      kind: 'photo',
      contentType: b.contentType || 'image/jpeg',
      size: Number(b.size) || 0,
    })
    if (!v.ok) {
      res.status(400).json({ error: v.error })
      return
    }
    await sql`update people set photo_url = ${b.url}, photo_pathname = ${b.pathname} where id = ${personId}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}

async function photoUrl(req, res, auth) {
  // Any signed-in user may view a colleague's avatar.
  const personId = req.query?.personId || auth.sub
  const rows = await sql`select photo_url from people where id = ${personId}`
  const url = rows[0]?.photo_url || null
  res.status(200).json({ url: url ? await signedReadUrl(url) : null })
}

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  const resource = req.query?.resource
  try {
    await ensureSchema()

    // Client-direct upload authenticates via its own signed clientPayload, not
    // our Authorization header, so it runs before the header auth gate.
    if (resource === 'blob-upload') return await blobUpload(req, res)

    const auth = requireAuth(req)
    if (!auth) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    if (resource === 'leave-balances')
      return await leaveBalances(req, res, auth)
    if (resource === 'holidays') return await holidays(req, res, auth)
    if (resource === 'documents') return await documents(req, res, auth)
    if (resource === 'document-url') return await documentUrl(req, res, auth)
    if (resource === 'photo') return await photo(req, res, auth)
    if (resource === 'photo-url') return await photoUrl(req, res, auth)
    res.status(404).json({ error: 'Unknown resource' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
