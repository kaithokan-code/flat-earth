import { useState } from 'react'
import { Flag, X } from 'lucide-react'
import { REPORT_REASONS } from '../../utils/content'

export function ReportModal({ open, onClose, onSubmit, targetLabel = 'content' }) {
  const [reason, setReason] = useState('spam')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit({ reason, description })
      setReason('spam')
      setDescription('')
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm grid place-items-center p-4"
      onClick={onClose}
    >
      <div
        className="fe-card w-full max-w-md p-6 bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="fe-badge fe-badge-yellow mb-2">
              <Flag className="w-3 h-3" /> MODERATION REPORT
            </span>
            <h3 id="report-modal-title" className="font-display text-xl font-bold text-white">
              Flag this {targetLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="text-muted hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="report-reason" className="fe-label">
              Reason
            </label>
            <select
              id="report-reason"
              className="fe-input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-desc" className="fe-label">
              Details (optional)
            </label>
            <textarea
              id="report-desc"
              className="fe-input"
              rows={3}
              maxLength={1000}
              placeholder="Briefly explain what happened..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="fe-btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="fe-btn-danger">
              {busy ? 'Submitting...' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
