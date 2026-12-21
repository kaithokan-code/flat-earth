import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, Check, Flag, Share2 } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { REACTIONS } from '../../utils/content'
import {
  isBookmarked,
  listReactions,
  submitReport,
  toggleBookmark,
  toggleReaction,
} from '../../services/interactions'
import { ReportModal } from '../ui/ReportModal'

export function ArticleActions({ article }) {
  const { user } = useAuth()
  const { notify } = useToast()
  const [reactions, setReactions] = useState([])
  const [bookmarked, setBookmarked] = useState(false)
  const [copied, setCopied] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [burst, setBurst] = useState(null)

  const load = useCallback(async () => {
    try {
      const [rx, bm] = await Promise.all([
        listReactions(article.id),
        user ? isBookmarked(article.id, user.id) : Promise.resolve(false),
      ])
      setReactions(rx)
      setBookmarked(bm)
    } catch (err) {
      console.warn('Could not load interactions:', err.message)
    }
  }, [article.id, user])

  useEffect(() => {
    load()
  }, [load])

  const myReaction = reactions.find((r) => r.user_id === user?.id)?.reaction_type

  const handleReact = async (type, emoji) => {
    if (!user) {
      notify('Sign in to react to this dispatch.', 'warn')
      return
    }
    setBurst({ id: Date.now(), emoji })
    setTimeout(() => setBurst(null), 800)

    try {
      await toggleReaction({
        articleId: article.id,
        userId: user.id,
        reactionType: type,
        existingType: myReaction,
      })
      await load()
    } catch (err) {
      notify(err.message || 'Could not update reaction.', 'error')
    }
  }

  const handleBookmark = async () => {
    if (!user) {
      notify('Sign in to bookmark articles.', 'warn')
      return
    }
    try {
      const next = await toggleBookmark({
        articleId: article.id,
        userId: user.id,
        currentlyBookmarked: bookmarked,
      })
      setBookmarked(next)
      notify(next ? 'Saved to your private vault.' : 'Removed from vault.', 'success')
    } catch (err) {
      notify(err.message || 'Could not update bookmark.', 'error')
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      notify('Article URL copied to clipboard.', 'success')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      notify('Copy the URL from your address bar to share.', 'info')
    }
  }

  const handleReport = async ({ reason, description }) => {
    await submitReport({
      reporterId: user.id,
      articleId: article.id,
      reason,
      description,
    })
    notify('Report logged for editorial review.', 'success')
  }

  return (
    <div className="fe-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
      <div className="flex flex-wrap items-center gap-2 relative">
        {REACTIONS.map(({ key, emoji, label }) => {
          const count = reactions.filter((r) => r.reaction_type === key).length
          const active = myReaction === key
          return (
            <motion.button
              key={key}
              type="button"
              whileTap={{ scale: 1.25 }}
              onClick={() => handleReact(key, emoji)}
              aria-label={`${label} (${count})`}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-full text-sm border inline-flex items-center gap-1.5 transition-colors ${
                active
                  ? 'border-ac bg-ac/15 text-white shadow-glowSm'
                  : 'border-line bg-elevated text-ink hover:border-ac/40'
              }`}
            >
              <span>{emoji}</span>
              <span className="font-mono text-xs">{count}</span>
            </motion.button>
          )
        })}

        <AnimatePresence>
          {burst && (
            <motion.span
              key={burst.id}
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -48, scale: 1.8 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="pointer-events-none absolute left-4 -top-2 text-2xl"
            >
              {burst.emoji}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleBookmark}
          className={`fe-btn-ghost py-1.5 px-3 text-xs ${
            bookmarked ? 'border-ac/50 text-ac' : ''
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
          {bookmarked ? 'Saved' : 'Save'}
        </button>

        <button type="button" onClick={handleShare} className="fe-btn-ghost py-1.5 px-3 text-xs">
          {copied ? <Check className="w-3.5 h-3.5 text-ac" /> : <Share2 className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Share'}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!user) return notify('Sign in to report content.', 'warn')
            setReportOpen(true)
          }}
          aria-label="Report article"
          className="fe-btn-ghost py-1.5 px-2.5 text-xs text-muted hover:text-danger"
        >
          <Flag className="w-3.5 h-3.5" />
        </button>
      </div>

      {!user && (
        <p className="sr-only">
          <Link to="/auth">Sign in</Link> to interact.
        </p>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onSubmit={handleReport}
        targetLabel="article"
      />
    </div>
  )
}
