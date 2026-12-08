// Upload a file by POSTing its raw bytes to our own authenticated endpoint,
// which validates and stores it in Vercel Blob server-side. No client token and
// no @vercel/blob in the browser bundle — just a normal authenticated request.
import { getToken } from './api'

export interface UploadedDocument {
  id: string
  personId: string
  category: string
  filename: string
  url: string
  contentType: string
  size: number
  createdAt: string
}

async function postFile(
  file: File,
  params: Record<string, string>,
): Promise<unknown> {
  const qs = new URLSearchParams(params).toString()
  let res: Response
  try {
    res = await fetch(`/api/hrms?${qs}`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: file,
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection.')
  }
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    throw new Error(
      (data as { error?: string })?.error || `Upload failed (${res.status})`,
    )
  }
  return data
}

/**
 * Fetch a private file from our authenticated endpoint and return an object URL
 * the browser can use in <img> / open in a tab. Returns null if there's none.
 * Caller should URL.revokeObjectURL(...) when done to avoid leaks.
 */
export async function fetchBlobObjectUrl(path: string): Promise<string | null> {
  let res: Response
  try {
    res = await fetch(path, {
      headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {},
    })
  } catch {
    return null
  }
  if (!res.ok) return null
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

/** Upload a profile photo for a person. */
export async function uploadPhoto(
  file: File,
  personId: string,
): Promise<{ ok: boolean }> {
  return (await postFile(file, {
    resource: 'upload',
    kind: 'photo',
    personId,
    filename: file.name,
  })) as { ok: boolean }
}

/** Upload a document for a person (HR only). Returns the saved record. */
export async function uploadDocument(
  file: File,
  personId: string,
  category: string,
): Promise<UploadedDocument> {
  return (await postFile(file, {
    resource: 'upload',
    kind: 'document',
    personId,
    category,
    filename: file.name,
  })) as UploadedDocument
}
