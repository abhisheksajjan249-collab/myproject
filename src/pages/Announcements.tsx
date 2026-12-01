import { useState } from 'react'
import { motion } from 'framer-motion'
import { Megaphone, Send } from 'lucide-react'
import { useHR } from '../context/HRContext'
import PageHeader from '../components/PageHeader'
import AnnouncementList from '../components/AnnouncementList'
import Toast from '../components/Toast'
import type { AnnouncementTone } from '../types'

export default function Announcements() {
  const { announcements, addAnnouncement, removeAnnouncement } = useHR()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tone, setTone] = useState<AnnouncementTone>('info')
  const [toast, setToast] = useState('')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    addAnnouncement({ title: title.trim(), body: body.trim(), tone })
    setTitle('')
    setBody('')
    setTone('info')
    setToast('Announcement posted to everyone')
  }

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Post updates that every employee and intern will see."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <form
          onSubmit={submit}
          className="card ring-grad space-y-4 p-6 lg:col-span-2"
        >
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Megaphone size={18} className="text-brand-600" /> New announcement
          </div>
          <div>
            <label className="label">Title</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Office closed on Monday"
            />
          </div>
          <div>
            <label className="label">Message</label>
            <textarea
              className="input min-h-[120px] resize-y"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the details…"
            />
          </div>
          <div>
            <label className="label">Tone</label>
            <select
              className="input"
              value={tone}
              onChange={(e) => setTone(e.target.value as AnnouncementTone)}
            >
              <option value="info">Info</option>
              <option value="success">Positive</option>
              <option value="warning">Important</option>
            </select>
          </div>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.97 }}
            disabled={!title.trim() || !body.trim()}
            className="btn-primary w-full"
          >
            <Send size={16} /> Post announcement
          </motion.button>
        </form>

        <div className="lg:col-span-3">
          <h2 className="mb-3 font-bold text-slate-900">
            Posted ({announcements.length})
          </h2>
          <AnnouncementList items={announcements} onRemove={removeAnnouncement} />
        </div>
      </div>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
