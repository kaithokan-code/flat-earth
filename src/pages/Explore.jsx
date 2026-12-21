import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Compass, Flame, Clock, X } from 'lucide-react'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import {
  listCategories,
  listPublishedArticles,
  listTags,
} from '../services/articles'
import { ArticleCard } from '../components/articles/ArticleCard'
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States'
import { EMPTY_COPY } from '../utils/humor'

const PAGE_SIZE = 9

export function Explore() {
  const [params, setParams] = useSearchParams()
  const sort = params.get('sort') || 'latest'
  const categorySlug = params.get('category') || ''
  const tagSlug = params.get('tag') || ''

  useDocumentMeta({
    title: 'Explore Archive',
    description: 'Browse latest and trending articles across every category on Flat Earth.',
  })

  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [articles, setArticles] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([listCategories(), listTags()])
      .then(([cats, tgs]) => {
        setCategories(cats)
        setTags(tgs.slice(0, 20))
      })
      .catch(() => {})
  }, [])

  const fetchPage = useCallback(
    async (offset = 0, append = false) => {
      if (append) setLoadingMore(true)
      else setLoading(true)
      setError('')

      try {
        const res = await listPublishedArticles({
          sort,
          categorySlug: categorySlug || null,
          tagSlug: tagSlug || null,
          limit: PAGE_SIZE,
          offset,
        })
        setTotal(res.count)
        setArticles((prev) => (append ? [...prev, ...res.items] : res.items))
      } catch (err) {
        setError(err.message || 'Could not load articles.')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [sort, categorySlug, tagSlug]
  )

  useEffect(() => {
    fetchPage(0, false)
  }, [fetchPage])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  const clearFilters = () => setParams({})

  const hasFilters = Boolean(categorySlug || tagSlug)
  const hasMore = articles.length < total

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="border-b border-line pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="fe-badge fe-badge-cyan mb-2">
            <Compass className="w-3 h-3" /> PUBLIC ARCHIVE
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Explore Dispatches
          </h1>
          <p className="text-muted text-sm mt-1">
            Filter every published article by topic, tag, or popularity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateParam('sort', 'latest')}
            className={sort === 'latest' ? 'fe-btn py-1.5 px-3 text-xs' : 'fe-btn-ghost py-1.5 px-3 text-xs'}
          >
            <Clock className="w-3.5 h-3.5" /> Latest
          </button>
          <button
            type="button"
            onClick={() => updateParam('sort', 'trending')}
            className={sort !== 'latest' ? 'fe-btn py-1.5 px-3 text-xs' : 'fe-btn-ghost py-1.5 px-3 text-xs'}
          >
            <Flame className="w-3.5 h-3.5" /> Popular
          </button>
        </div>
      </div>

      {/* Category & tag filters */}
      <div className="space-y-4">
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateParam('category', '')}
              className={`fe-badge cursor-pointer transition-colors ${
                !categorySlug ? 'fe-badge-cyan' : 'hover:border-ac/40'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`fe-badge cursor-pointer transition-colors ${
                  categorySlug === cat.slug ? 'fe-badge-cyan' : 'hover:border-ac/40'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted mr-1">
              Tags:
            </span>
            {tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() =>
                  updateParam('tag', tagSlug === tag.slug ? '' : tag.slug)
                }
                className={`text-xs font-mono px-2.5 py-1 rounded-md border transition-colors ${
                  tagSlug === tag.slug
                    ? 'border-warn/60 bg-warn/10 text-warn'
                    : 'border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}

        {hasFilters && (
          <div className="flex items-center gap-2 text-xs font-mono text-muted">
            <span>Showing {total} filtered result{total === 1 ? '' : 's'}.</span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-ac hover:underline inline-flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Clear filters
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchPage(0, false)} />
      ) : articles.length === 0 ? (
        <EmptyState
          badge={EMPTY_COPY.articles.badge}
          title={hasFilters ? 'No files match these filters.' : EMPTY_COPY.articles.title}
          body={
            hasFilters
              ? 'Try clearing your category or tag selection.'
              : EMPTY_COPY.articles.body
          }
          action={
            hasFilters ? (
              <button type="button" onClick={clearFilters} className="fe-btn-ghost">
                Clear filters
              </button>
            ) : (
              <Link to="/editor" className="fe-btn">
                Write the first article
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          {hasMore && (
            <div className="text-center pt-4">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchPage(articles.length, true)}
                className="fe-btn-ghost px-8 py-2.5"
              >
                {loadingMore ? 'Loading more...' : 'Load more dispatches'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
