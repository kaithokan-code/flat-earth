import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle,
  Flag,
  FolderPlus,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { deleteArticle, listCategories } from '../services/articles'
import {
  adminCreateCategory,
  adminDeleteCategory,
  adminGetStats,
  adminListAllArticles,
  adminListReports,
  adminListUsers,
  adminRemoveUser,
  adminToggleArticleFlag,
  adminUpdateReportStatus,
} from '../services/profiles'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { formatDate } from '../utils/format'

export function Admin() {
  const { isAdmin } = useAuth()
  const { notify } = useToast()
  useDocumentMeta({ title: 'Admin Console' })

  const [tab, setTab] = useState('reports')
  const [stats, setStats] = useState(null)
  const [reports, setReports] = useState([])
  const [articles, setArticles] = useState([])
  const [users, setUsers] = useState([])
  const [categories, setCategories] = useState([])
  const [newCat, setNewCat] = useState({ name: '', description: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    setError('')
    try {
      const [s, r, a, u, c] = await Promise.all([
        adminGetStats(),
        adminListReports(),
        adminListAllArticles(),
        adminListUsers(),
        listCategories(),
      ])
      setStats(s)
      setReports(r)
      setArticles(a)
      setUsers(u)
      setCategories(c)
    } catch (err) {
      setError(err.message || 'Could not load admin console.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    load()
  }, [load])

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20">
        <EmptyState
          badge="ACCESS DENIED"
          title="Administrator clearance required."
          body="This sector is enforced server-side by PostgreSQL Row Level Security."
          action={<Link to="/" className="fe-btn">Return Home</Link>}
        />
      </div>
    )
  }

  if (loading) return <LoadingState message="VERIFYING CLEARANCE LEVEL..." />
  if (error) return <div className="max-w-5xl mx-auto px-4 py-12"><ErrorState message={error} onRetry={load} /></div>

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    if (!newCat.name.trim()) return
    try {
      await adminCreateCategory(newCat)
      setNewCat({ name: '', description: '' })
      notify('Category created.', 'success')
      await load()
    } catch (err) {
      notify(err.message || 'Could not create category.', 'error')
    }
  }

  const handleToggleFlag = async (article, field) => {
    try {
      await adminToggleArticleFlag(article.id, field, !article[field])
      notify('Editorial flag updated.', 'success')
      await load()
    } catch (err) {
      notify(err.message || 'Could not update flag.', 'error')
    }
  }

  const handleRemoveUser = async (u) => {
    if (!window.confirm(`Permanently remove @${u.username} and all their content?`)) return
    try {
      await adminRemoveUser(u.id)
      notify(`Removed @${u.username}.`, 'info')
      await load()
    } catch (err) {
      notify(err.message || 'Could not remove user.', 'error')
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="border-b border-line pb-5">
        <span className="fe-badge fe-badge-yellow mb-2">
          <Shield className="w-3 h-3" /> SECTOR OMEGA
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Admin Console
        </h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ['Users', stats.total_users],
            ['Published', stats.total_published],
            ['Drafts', stats.total_drafts],
            ['Comments', stats.total_comments],
            ['Reactions', stats.total_reactions],
            ['Open Reports', stats.open_reports],
            ['Subscribers', stats.newsletter_subscribers],
          ].map(([label, val]) => (
            <div key={label} className="fe-card p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                {label}
              </p>
              <p className="font-display text-2xl font-bold text-white mt-1">{val ?? 0}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {[
          ['reports', `Reports (${reports.filter((r) => r.status === 'open').length})`],
          ['articles', `Articles (${articles.length})`],
          ['users', `Users (${users.length})`],
          ['categories', `Categories (${categories.length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={tab === key ? 'fe-btn py-1.5 px-4 text-xs' : 'fe-btn-ghost py-1.5 px-4 text-xs'}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="fe-card p-8 text-center text-muted text-sm">
              <Flag className="w-5 h-5 mx-auto mb-2 text-ac" />
              No reports in the queue.
            </div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="fe-card p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`fe-badge ${r.status === 'open' ? 'fe-badge-red' : ''}`}>
                      {r.status}
                    </span>
                    <span className="fe-badge fe-badge-yellow">{r.reason}</span>
                    <span className="text-xs font-mono text-muted">
                      by @{r.reporter?.username || 'unknown'} · {formatDate(r.created_at)}
                    </span>
                  </div>
                  {r.status === 'open' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateReportStatus(r.id, 'resolved')
                          notify('Report marked resolved.', 'success')
                          load()
                        }}
                        className="fe-btn-ghost py-1 px-3 text-xs text-ac"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Resolve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateReportStatus(r.id, 'dismissed')
                          notify('Report dismissed.', 'info')
                          load()
                        }}
                        className="fe-btn-ghost py-1 px-3 text-xs"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
                {r.article && (
                  <p className="text-sm text-white">
                    Article:{' '}
                    <Link to={`/article/${r.article.slug}`} className="text-ac hover:underline">
                      {r.article.title}
                    </Link>
                  </p>
                )}
                {r.comment && (
                  <p className="text-sm text-ink/90">Comment: &ldquo;{r.comment.body}&rdquo;</p>
                )}
                {r.description && <p className="text-xs text-muted">{r.description}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'articles' && (
        <div className="space-y-3">
          {articles.map((a) => (
            <div
              key={a.id}
              className="fe-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`fe-badge ${a.status === 'published' ? 'fe-badge-cyan' : 'fe-badge-yellow'}`}>
                    {a.status}
                  </span>
                  <span className="text-xs font-mono text-muted">
                    @{a.author?.username} · {a.view_count || 0} views
                  </span>
                </div>
                <Link
                  to={`/article/${a.slug}`}
                  className="font-display font-bold text-white hover:text-ac truncate block"
                >
                  {a.title}
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleFlag(a, 'is_featured')}
                  className={`fe-btn-ghost py-1 px-2.5 text-xs ${a.is_featured ? 'border-warn text-warn' : ''}`}
                >
                  <Star className="w-3.5 h-3.5" /> Featured
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFlag(a, 'is_editors_pick')}
                  className={`fe-btn-ghost py-1 px-2.5 text-xs ${a.is_editors_pick ? 'border-ac text-ac' : ''}`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Pick
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Delete this article?')) return
                    await deleteArticle(a.id)
                    notify('Article deleted.', 'info')
                    load()
                  }}
                  className="fe-btn-danger py-1 px-2.5 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2.5">
          {users.map((u) => (
            <div key={u.id} className="fe-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Users className="w-4 h-4 text-muted shrink-0" />
                <div className="min-w-0">
                  <Link
                    to={`/profile/${u.username}`}
                    className="font-medium text-white hover:text-ac truncate block"
                  >
                    {u.display_name || u.username}{' '}
                    <span className="font-mono text-xs text-muted">@{u.username}</span>
                  </Link>
                  <p className="text-[11px] font-mono text-muted">
                    Joined {formatDate(u.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {u.role === 'admin' ? (
                  <span className="fe-badge fe-badge-yellow">ADMIN</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRemoveUser(u)}
                    className="fe-btn-danger py-1 px-3 text-xs"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="fe-card p-5 space-y-3">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-ac" /> Add Category
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Category name"
                className="fe-input"
                value={newCat.name}
                onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Short description"
                className="fe-input"
                value={newCat.description}
                onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              />
            </div>
            <button type="submit" className="fe-btn">Create Category</button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => (
              <div key={cat.id} className="fe-card p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-white">{cat.name}</p>
                  <p className="font-mono text-[11px] text-ac">/{cat.slug}</p>
                  {cat.description && (
                    <p className="text-xs text-muted mt-1">{cat.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete category "${cat.name}"?`)) return
                    await adminDeleteCategory(cat.id)
                    notify('Category deleted.', 'info')
                    load()
                  }}
                  aria-label={`Delete ${cat.name}`}
                  className="text-muted hover:text-danger p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
