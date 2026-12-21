import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, Clock, Edit3, Eye, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import {
  deleteArticle,
  getArticleBySlug,
  getRelatedArticles,
  incrementArticleViews,
} from '../services/articles'
import { ArticleRenderer } from '../components/articles/ArticleRenderer'
import { ArticleActions } from '../components/articles/ArticleActions'
import { ArticleCard } from '../components/articles/ArticleCard'
import { CommentsSection } from '../components/comments/CommentsSection'
import { Avatar } from '../components/ui/Avatar'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { formatDate, makeFileRef, safeUrl } from '../utils/format'

export function Article() {
  const { slug } = useParams()
  const { user, isAdmin } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [article, setArticle] = useState(null)
  const [related, setRelated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useDocumentMeta({
    title: article?.title || 'Dispatch',
    description: article?.excerpt || article?.subtitle || 'Read on Flat Earth.',
    image: safeUrl(article?.cover_image_url),
    type: 'article',
  })

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    getArticleBySlug(slug)
      .then(async (data) => {
        if (!active) return
        setArticle(data)
        if (data) {
          if (data.status === 'published') {
            incrementArticleViews(data.id)
          }
          try {
            const rel = await getRelatedArticles(data, 3)
            if (active) setRelated(rel)
          } catch {
            // Non-fatal
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load article.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug])

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this article?')) return
    try {
      await deleteArticle(article.id)
      notify('Article removed from the archive.', 'info')
      navigate('/dashboard')
    } catch (err) {
      notify(err.message || 'Could not delete article.', 'error')
    }
  }

  if (loading) return <LoadingState message="DECLASSIFYING DOCUMENT..." />
  if (error) return <div className="max-w-3xl mx-auto px-4 py-16"><ErrorState message={error} /></div>
  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20">
        <EmptyState
          badge="FILE REDACTED"
          title="Article not found."
          body="This dispatch may be a private draft, deleted, or never existed in this timeline."
          action={<Link to="/explore" className="fe-btn">Back to Archive</Link>}
        />
      </div>
    )
  }

  const canManage = user?.id === article.author_id || isAdmin
  const cover = safeUrl(article.cover_image_url)

  return (
    <article className="max-w-4xl mx-auto px-4 py-10 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.1em] text-muted hover:text-ac"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to archive
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            <Link
              to={`/editor/${article.id}`}
              className="fe-btn-ghost py-1.5 px-3 text-xs"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="fe-btn-danger py-1.5 px-3 text-xs"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Article Header */}
      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="fe-badge font-mono">REF: {makeFileRef(article.id)}</span>
          {article.status === 'draft' && (
            <span className="fe-badge fe-badge-yellow">DRAFT PREVIEW</span>
          )}
          {article.category && (
            <Link
              to={`/explore?category=${encodeURIComponent(article.category.slug)}`}
              className="fe-badge fe-badge-cyan hover:opacity-80"
            >
              {article.category.name}
            </Link>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.12] tracking-tight">
          {article.title}
        </h1>

        {article.subtitle && (
          <p className="text-lg sm:text-xl text-muted leading-relaxed">
            {article.subtitle}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-line">
          <Link
            to={article.author?.username ? `/profile/${article.author.username}` : '#'}
            className="flex items-center gap-3 group"
          >
            <Avatar user={article.author} size={42} />
            <div>
              <p className="text-sm font-semibold text-white group-hover:text-ac transition-colors">
                {article.author?.display_name || article.author?.username || 'Anonymous'}
              </p>
              <p className="text-xs font-mono text-muted">
                @{article.author?.username || 'agent'}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(article.published_at || article.created_at)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {article.reading_time || 1} min read
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              {article.view_count || 0} views
            </span>
          </div>
        </div>
      </header>

      {/* Cover Image */}
      {cover && (
        <figure className="overflow-hidden rounded-2xl border border-line bg-elevated">
          <img
            src={cover}
            alt={article.title}
            className="w-full max-h-[520px] object-cover"
          />
        </figure>
      )}

      {/* Body */}
      <div className="max-w-3xl mx-auto">
        <ArticleRenderer content={article.content} />

        {/* Tags */}
        {article.tags?.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-10 pt-6 border-t border-line">
            {article.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/explore?tag=${encodeURIComponent(tag.slug)}`}
                className="text-xs font-mono px-3 py-1 rounded-full border border-line bg-surface text-muted hover:text-ac hover:border-ac/40 transition-colors"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Reactions / Bookmark / Share / Report */}
      {article.status === 'published' && (
        <div className="max-w-3xl mx-auto space-y-12 pt-4">
          <ArticleActions article={article} />
          <CommentsSection articleId={article.id} />
        </div>
      )}

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="pt-10 border-t border-line space-y-6">
          <h2 className="font-display text-2xl font-bold text-white">
            Related Dispatches
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
