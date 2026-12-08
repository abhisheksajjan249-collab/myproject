import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { uploadPhoto, fetchBlobObjectUrl } from '../../lib/blob'
import Avatar from '../Avatar'

/**
 * Shows an employee's profile photo (fetched as a signed URL) with an initials
 * fallback. When `editable`, allows uploading a new photo to Vercel Blob.
 */
export default function ProfilePhoto({
  personId,
  first,
  last,
  color,
  size = 72,
  editable = false,
}: {
  personId: string
  first: string
  last: string
  color: string
  size?: number
  editable?: boolean
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const loadPhoto = useCallback(async () => {
    const objUrl = await fetchBlobObjectUrl(
      `/api/hrms?resource=photo-file&personId=${encodeURIComponent(personId)}`,
    )
    setUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return objUrl
    })
  }, [personId])

  useEffect(() => {
    loadPhoto()
    // revoke the object URL on unmount
    return () =>
      setUrl((prev) => (prev ? (URL.revokeObjectURL(prev), null) : null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadPhoto])

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setError('')
    try {
      await uploadPhoto(file, personId)
      await loadPhoto()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {url ? (
        <img
          src={url}
          alt={`${first} ${last}`}
          width={size}
          height={size}
          className="rounded-full object-cover ring-2 ring-white shadow-sm"
          style={{ width: size, height: size }}
        />
      ) : (
        <Avatar first={first} last={last} color={color} size={size} />
      )}

      {editable && (
        <>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-brand-600 text-white shadow hover:bg-brand-500"
            title="Change photo"
          >
            {busy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Camera size={14} />
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={onPick}
            className="hidden"
          />
        </>
      )}
      {error && (
        <p className="absolute left-0 top-full mt-1 w-40 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  )
}
