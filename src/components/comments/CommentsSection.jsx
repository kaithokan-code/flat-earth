import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag, MessageSquare, Send, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
  addComment,
  deleteComment,
  listComments,
  submitReport,
} from '../../services/interactions'
import { Avatar } from '../ui/Avatar'
import { ReportModal } from '../ui/ReportModal'
import { formatRelativeTime } from '../../utils/format'

export function CommentsSection({ articleId }) {
  const { user, isAdmin } = useAuth()
  const { notify } = useToast()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [body, setBody] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reportTargetId, setReportTargetId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await listComments(articleId)
      setComments(data)
    } catch (err) {
      setError(err.message || 'Could not load comments.')
    } finally {
      setLoading(false)
    }
  }, [articleId])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!body.trim()) return
    setSubmitting(true)
    try {
      await addComment({ articleId, userId: user.id, body })
      setBody('')
      await load()
      notify('Comment transmitted.', 'success')
    } catch (err) {
      notify(err.message || 'Could not post comment.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return
    try {
      await deleteComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      notify('Comment deleted.', 'info')
    } catch (err) {
      notify(err.message || 'Could not delete comment.', 'error')
    }
  }

  const handleReport = async ({ reason, description }) => {
    await submitReport({
      reporterId: user.id,
      commentId: reportTargetId,
      reason,
      description,
    })
    notify('Comment reported to moderators.', 'success')
  }

  return (
    <section id="comments" className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
          <MessageSquare className="w-5 h-5 text-ac" />
          Field Notes
          <span className="font-mono text-sm text-muted">({comments.length})</span>
        </h2>
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="fe-card p-4 space-y-3">
          <label htmlFor="comment-body" className="fe-label">
            Add your commentary
          </label>
          <textarea
            id="comment-body"
            rows={3}
            maxLength={2000}
            className="fe-input"
            placeholder="Share a thought, question, or suspiciously accurate observation..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex justify-end">
            <button type="submit" disabled={submitting || !body.trim()} className="fe-btn">
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Posting...' : 'Post comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="fe-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Want to join the discussion? Sign in to leave a comment.
          </p>
          <Link to="/auth" className="fe-btn shrink-0">
            Sign in to comment
          </Link>
        </div>
      )}

      {error && (
        <p className="text-sm text-danger font-mono">{error}</p>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="fe-skeleton h-20" />
          <div className="fe-skeleton h-20" />
        </div>
      ) : comments.length === 0 ? (
        <div className="fe-card p-6 text-center text-sm text-muted">
          No comments yet. Be the first voice in the static.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const canDelete = user?.id === c.user_id || isAdmin
            return (
              <div key={c.id} className="fe-card p-4 flex gap-3">
                <Link to={c.author?.username ? `/profile/${c.author.username}` : '#'}>
                  <Avatar user={c.author} size={34} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Link
                        to={c.author?.username ? `/profile/${c.author.username}` : '#'}
                        className="text-sm font-semibold text-white hover:text-ac truncate"
                      >
                        {c.author?.display_name || c.author?.username || 'Anonymous'}
                      </Link>
                      {c.author?.role === 'admin' && (
                        <span className="fe-badge fe-badge-cyan text-[9px]">ADMIN</span>
                      )}
                      <span className="text-[11px] font-mono text-muted">
                        {formatRelativeTime(c.created_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {user && user.id !== c.user_id && (
                        <button
                          type="button"
                          onClick={() => setReportTargetId(c.id)}
                          aria-label="Report comment"
                          className="p-1 text-muted hover:text-warn transition-colors"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          aria-label="Delete comment"
                          className="p-1 text-muted hover:text-danger transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-ink/90 mt-1.5 whitespace-pre-wrap leading-relaxed">
                    {c.body}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ReportModal
        open={Boolean(reportTargetId)}
        onClose={() => setReportTargetId(null)}
        onSubmit={handleReport}
        targetLabel="comment"
      />
    </section>
  )
}
