// Pure helpers for employee photos & documents (no DB, no Blob) — unit-tested.
// These enforce the security-relevant rules: a content-type allow-list, byte
// caps, filename sanitization (incl. path-traversal defence) and category
// validation. The actual Blob I/O lives in the handlers and is deploy-verified.

export const DOCUMENT_CATEGORIES = [
  'offer_letter',
  'appointment_letter',
  'experience_letter',
  'internship_certificate',
  'policy',
  'other',
]

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
]

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024 // 4 MB
// Uploads post through our serverless function, so cap under Vercel's ~4.5 MB
// request-body limit.
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024 // 4 MB

export function allowedTypes(kind) {
  return kind === 'photo' ? PHOTO_TYPES : DOCUMENT_TYPES
}
export function maxBytes(kind) {
  return kind === 'photo' ? MAX_PHOTO_BYTES : MAX_DOCUMENT_BYTES
}

/** Validate a proposed upload. Never trust the filename alone. */
export function validateUpload({ kind, contentType, size }) {
  if (kind !== 'photo' && kind !== 'document') {
    return { ok: false, error: 'Invalid upload kind.' }
  }
  if (!allowedTypes(kind).includes(contentType)) {
    return { ok: false, error: 'Unsupported file type.' }
  }
  if (typeof size === 'number' && size > maxBytes(kind)) {
    const mb = Math.round(maxBytes(kind) / (1024 * 1024))
    return { ok: false, error: `File is too large (max ${mb} MB).` }
  }
  return { ok: true }
}

/** Strip anything unsafe from a filename — defeats path traversal / odd chars. */
export function sanitizeFilename(name) {
  const base = String(name || 'file')
    .replace(/\\/g, '/')
    .split('/')
    .pop()
  return (base || 'file').replace(/[^\w.\-]+/g, '_').slice(0, 100) || 'file'
}

/** Blob pathname namespaced by kind + person; collision-proofed by timestamp. */
export function buildPathname({ kind, personId, filename }) {
  const folder = kind === 'photo' ? 'photos' : 'documents'
  const pid = sanitizeFilename(personId || 'unknown')
  return `${folder}/${pid}/${Date.now()}-${sanitizeFilename(filename)}`
}

export function pickDocCategory(c) {
  return DOCUMENT_CATEGORIES.includes(c) ? c : 'other'
}

export function toDocument(r) {
  return {
    id: r.id,
    personId: r.person_id,
    category: r.category,
    filename: r.filename,
    pathname: r.pathname,
    url: r.url,
    contentType: r.content_type,
    size: r.size,
    uploadedBy: r.uploaded_by,
    createdAt: r.created_at,
  }
}
