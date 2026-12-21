import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Edit3,
  ExternalLink,
  FileText,
  Heart,
  MessageSquare,
  PenLine,
  Settings,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { deleteArticle, listMyArticles } from '../services/articles'
import { listMyBookmarks } from '../services/interactions'
import { getDashboardStats } from '../services/profiles'
import { ArticleCard } from '../components/articles/ArticleCard'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { EMPTY_COPY } from '../utils/humor'
import { formatDate } from '../utils/format'

export function Dashboard() {
  const { user, profile } = useAuth()
  const { notify } = useToast()
  useDocumentMeta({ title: 'Dashboard' })

  const [tab, setTab] = useState('published') // 'published' | 'drafts' | 'bookmarks'
  const [stats, setStats] = useState({
    published: 0,
    drafts: 0,
    commentsReceived: 0,
    reactionsReceived: 0,
  })
  const [articles, setArticles] = useState([])
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const [s, allMine, bm] = await Promise.all([
        getDashboardStats(user.id),
        listMyArticles(user.id),
        listMyBookmarks(user.id),
      ])
      setStats(s)
      setArticles(allMine)
      setBookmarks(bm)
    } catch (err) {
      setError(err.message || 'Could not load dashboard.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this article permanently?')) return
    try {
      await deleteArticle(id)
      notify('Article deleted.', 'info')
      await load()
    } catch (err) {
      notify(err.message || 'Could not delete article.', 'error')
    }
  }

  const publishedList = articles.filter((a) => a.status === 'published')
  const draftList = articles.filter((a) => a.status === 'draft')

  if (loading) return <LoadingState message="SYNCING YOUR DESK..." />
  if (error) return <div className="max-w-5xl mx-auto px-4 py-12"><ErrorState message={error} onRetry={load} /></div>

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <span className="fe-badge fe-badge-cyan mb-2">CONTRIBUTOR DESK</span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Welcome, {profile?.display_name || profile?.username || 'Agent'}
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage your drafts, published dispatches, and private reading vault.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/settings" className="fe-btn-ghost">
            <Settings className="w-4 h-4" /> Settings
          </Link>
          <Link to="/editor" className="fe-btn">
            <PenLine className="w-4 h-4" /> New Article
          </Link>
        </div>
      </div>

      {/* Real DB-backed Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fe-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-ac" /> Published
          </p>
          <p className="font-display text-3xl font-bold text-white mt-2">{stats.published}</p>
        </div>
        <div className="fe-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
            <Edit3 className="w-3.5 h-3.5 text-warn" /> Drafts
          </p>
          <p className="font-display text-3xl font-bold text-white mt-2">{stats.drafts}</p>
        </div>
        <div className="fe-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-ac" /> Comments
          </p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {stats.commentsReceived}
          </p>
        </div>
        <div className="fe-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-danger" /> Reactions
          </p>
          <p className="font-display text-3xl font-bold text-white mt-2">
            {stats.reactionsReceived}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        <button
          type="button"
          onClick={() => setTab('published')}
          className={tab === 'published' ? 'fe-btn py-1.5 px-4 text-xs' : 'fe-btn-ghost py-1.5 px-4 text-xs'}
        >
          Published ({publishedList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('drafts')}
          className={tab === 'drafts' ? 'fe-btn py-1.5 px-4 text-xs' : 'fe-btn-ghost py-1.5 px-4 text-xs'}
        >
          Drafts ({draftList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('bookmarks')}
          className={tab === 'bookmarks' ? 'fe-btn py-1.5 px-4 text-xs' : 'fe-btn-ghost py-1.5 px-4 text-xs'}
        >
          <Bookmark className="w-3.5 h-3.5" /> Saved Vault ({bookmarks.length})
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'bookmarks' ? (
        bookmarks.length === 0 ? (
          <EmptyState
            badge={EMPTY_COPY.bookmarks.badge}
            title={EMPTY_COPY.bookmarks.title}
            body={EMPTY_COPY.bookmarks.body}
            action={<Link to="/explore" className="fe-btn">Explore Archive</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {bookmarks.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        )
      ) : (
        (() => {
          const list = tab === 'published' ? publishedList : draftList
          if (!list.length) {
            return (
              <EmptyState
                badge={tab === 'drafts' ? EMPTY_COPY.drafts.badge : EMPTY_COPY.articles.badge}
                title={tab === 'drafts' ? EMPTY_COPY.drafts.title : 'No published articles yet.'}
                body={
                  tab === 'drafts'
                    ? EMPTY_COPY.drafts.body
                    : 'Open the editor to publish your first dispatch.'
                }
                action={<Link to="/editor" className="fe-btn">Write an Article</Link>}
              />
            )
          }

          return (
            <div className="space-y-3">
              {list.map((article) => (
                <div
                  key={article.id}
                  className="fe-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className={`fe-badge ${
                          article.status === 'published' ? 'fe-badge-cyan' : 'fe-badge-yellow'
                        }`}
                      >
                        {article.status}
                      </span>
                      {article.category && (
                        <span className="text-[11px] font-mono text-muted">
                          {article.category.name}
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-muted">
                        Updated {formatDate(article.updated_at)}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white truncate">
                      {article.title}
                    </h3>
                    {article.excerpt && (
                      <p className="text-sm text-muted truncate mt-0.5">{article.excerpt}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/article/${article.slug}`}
                      className="fe-btn-ghost py-1.5 px-3 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View
                    </Link>
                    <Link
                      to={`/editor/${article.id}`}
                      className="fe-btn-ghost py-1.5 px-3 text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(article.id)}
                      aria-label={`Delete ${article.title}`}
                      className="fe-btn-danger py-1.5 px-2.5 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        })()
      )}
    </div>
  )
}
