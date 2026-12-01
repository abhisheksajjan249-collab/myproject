import { motion } from 'framer-motion'
import { Database, RotateCcw, Info } from 'lucide-react'
import { useState } from 'react'
import { useHR } from '../context/HRContext'
import PageHeader from '../components/PageHeader'
import Toast from '../components/Toast'

export default function Settings() {
  const { people, resetData, session } = useHR()
  const [toast, setToast] = useState('')

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Manage the HR console and demo data"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Info size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Account</h2>
            <p className="text-sm text-slate-500">
              Signed in as {session?.name} ({session?.email})
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card mt-5 p-6"
      >
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent-500/10 text-accent-600">
            <Database size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Data</h2>
            <p className="text-sm text-slate-500">
              {people.length} records stored locally in this browser
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          This is the frontend layer. All data lives in your browser's
          localStorage until a backend API is connected. Resetting restores the
          original sample records.
        </div>

        <button
          onClick={() => {
            resetData()
            setToast('Sample data restored')
          }}
          className="btn-ghost mt-5"
        >
          <RotateCcw size={16} /> Reset to sample data
        </button>
      </motion.div>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
