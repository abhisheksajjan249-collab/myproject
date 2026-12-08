import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, Upload, Download, Trash2, Loader2 } from 'lucide-react'
import { api } from '../../lib/api'
import { uploadFile } from '../../lib/blob'
import type { EmployeeDocument } from '../../types'
import { formatDate } from '../../lib/format'

const CATEGORIES = [
  { value: 'offer_letter', label: 'Offer letter' },
  { value: 'appointment_letter', label: 'Appointment letter' },
  { value: 'experience_letter', label: 'Experience letter' },
  { value: 'internship_certificate', label: 'Internship certificate' },
  { value: 'policy', label: 'Company policy' },
  { value: 'other', label: 'Other' },
]
const LABEL: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label]),
)

function prettySize(bytes: number) {
  if (!bytes) return ''
  const kb = bytes / 1024
  return kb < 1024 ? `${Math.round(kb)} KB` : `${(kb / 1024).toFixed(1)} MB`
}

export default function DocumentsPanel({
  personId,
  canManage = false,
}: {
  personId: string
  canManage?: boolean
}) {
  const [docs, setDocs] = useState<EmployeeDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [category, setCategory] = useState('offer_letter')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setDocs(await api.documents(personId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load documents.')
    } finally {
      setLoading(false)
    }
  }, [personId])

  useEffect(() => {
    load()
  }, [load])

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const up = await uploadFile(file, {
        kind: 'document',
        personId,
        category,
      })
      await api.saveDocument({
        personId,
        category,
        filename: up.filename,
        pathname: up.pathname,
        url: up.url,
        contentType: up.contentType,
        size: up.size,
      })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function download(id: string) {
    try {
      const { url } = await api.documentUrl(id)
      if (url) window.open(url, '_blank', 'noopener,noreferrer')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the document.')
    }
  }

  async function remove(id: string) {
    await api.deleteDocument(id)
    await load()
  }

  return (
    <section className="card ring-grad p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <FileText size={18} className="text-brand-600" /> Documents
        </h2>
        {canManage && (
          <div className="flex items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input h-9 w-auto py-1"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="btn-primary h-9"
            >
              {busy ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Upload size={15} />
              )}
              Upload
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
              onChange={onPick}
              className="hidden"
            />
          </div>
        )}
      </div>

      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : docs.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          {canManage
            ? 'No documents yet. Upload an offer letter, policy or certificate.'
            : 'No documents shared with you yet.'}
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center gap-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <FileText size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">
                  {d.filename}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {LABEL[d.category] || d.category}
                  {d.size ? ` · ${prettySize(d.size)}` : ''} ·{' '}
                  {formatDate(d.createdAt)}
                </p>
              </div>
              <button
                onClick={() => download(d.id)}
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-brand-50 hover:text-brand-700"
                title="View / download"
              >
                <Download size={16} />
              </button>
              {canManage && (
                <button
                  onClick={() => remove(d.id)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
