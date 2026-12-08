// Client-direct upload to Vercel Blob. Bytes go straight from the browser to
// Blob (never through our serverless function), so there's no body-size limit
// and no multipart handling. Our `/api/hrms?resource=blob-upload` route only
// issues a scoped, authenticated token (it verifies the session token we pass
// in clientPayload). After the upload resolves we persist metadata via our API.
import { getToken } from './api'

export interface UploadResult {
  url: string
  pathname: string
  contentType: string
  size: number
  filename: string
}

export async function uploadFile(
  file: File,
  opts: { kind: 'photo' | 'document'; personId: string; category?: string },
): Promise<UploadResult> {
  const { upload } = await import('@vercel/blob/client')
  const folder = opts.kind === 'photo' ? 'photos' : 'documents'
  const pathname = `${folder}/${opts.personId}/${Date.now()}-${file.name}`
  const blob = await upload(pathname, file, {
    // NOTE: a private store enforces privacy via the server-issued token. If
    // your installed @vercel/blob requires access:'private' for a private
    // store, switch this to 'private' (it will type-check on that version).
    access: 'public',
    contentType: file.type,
    handleUploadUrl: '/api/hrms?resource=blob-upload',
    clientPayload: JSON.stringify({
      token: getToken(),
      kind: opts.kind,
      personId: opts.personId,
      category: opts.category,
    }),
  })
  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType: file.type,
    size: file.size,
    filename: file.name,
  }
}
