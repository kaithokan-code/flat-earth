import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { searchPublishedArticles } from '../services/articles'
import { ArticleCard } from '../components/articles/ArticleCard'
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States'
import { EMPTY_COPY } from '../utils/humor'

export function Search() {
  const [params, setParams] = useSearchParams()
  const initialQuery = params.get('q') || ''
  const [input, setInput] = useState(initialQuery)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(Boolean(initialQuery))
  const [error, setError] = useState('')

  useDocumentMeta({
    title: initialQuery ? `Search: ${initialQuery}` : 'Search Archive',
    description: 'Full-text search across published articles on Flat Earth.',
  })

  useEffect(() => {
    const q = (params.get('q') || '').trim()
    setInput(q)
    if (!q) {
      setResults([])
      setSearched(false)
      return
    }

    let active = true
    setLoading(true)
    setError('')
    setSearched(true)

    searchPublishedArticles(q)
      .then((rows) => {
        if (active) setResults(rows)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Search failed.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [params])

  const onSubmit = (e) => {
    e.preventDefault()
    const q = input.trim()
    if (q) setParams({ q })
    else setParams({})
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="max-w-2xl mx-auto text-center space-y-4">
        <span className="fe-badge fe-badge-cyan">
          <SearchIcon className="w-3 h-3" /> ARCHIVE QUERY
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Search Flat Earth
        </h1>
        <p className="text-muted text-sm">
          PostgreSQL full-text search across titles, excerpts, content, categories, and tags.
        </p>

        <form onSubmit={onSubmit} className="flex gap-2 pt-2">
          <input
            type="search"
            className="fe-input flex-1"
            placeholder="Try keywords, topics, or suspiciously specific phrases..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoFocus
          />
          <button type="submit" className="fe-btn shrink-0 px-6">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <SkeletonGrid count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setParams({ q: input.trim() })} />
      ) : searched && results.length === 0 ? (
        <EmptyState
          badge={EMPTY_COPY.search.badge}
          title={EMPTY_COPY.search.title}
          body={EMPTY_COPY.search.body}
        />
      ) : results.length > 0 ? (
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
            {results.length} matching dispatch{results.length === 1 ? '' : 'es'} located
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {results.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
