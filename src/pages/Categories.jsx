import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, FolderOpen } from 'lucide-react'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { listCategories } from '../services/articles'
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States'

export function Categories() {
  useDocumentMeta({
    title: 'Categories',
    description: 'Browse all publishing departments and topics on Flat Earth.',
  })

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setCategories(await listCategories())
    } catch (err) {
      setError(err.message || 'Could not load categories.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <div className="border-b border-line pb-6">
        <span className="fe-badge fe-badge-cyan mb-2">
          <FolderOpen className="w-3 h-3" /> DEPARTMENTS
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Categories
        </h1>
        <p className="text-muted text-sm mt-1">
          Every topic is fair game. Pick a department to inspect its files.
        </p>
      </div>

      {loading ? (
        <SkeletonGrid count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : categories.length === 0 ? (
        <EmptyState
          badge="NO DEPARTMENTS"
          title="No categories configured yet."
          body="Run the initial Supabase migrations or add categories from the Admin Console."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/explore?category=${encodeURIComponent(cat.slug)}`}
              className="group fe-card fe-card-hover p-6 flex flex-col justify-between min-h-[150px]"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted mb-3">
                  <span>DEPT-{String(idx + 1).padStart(2, '0')}</span>
                  <ArrowUpRight className="w-4 h-4 text-muted group-hover:text-ac transition-colors" />
                </div>
                <h2 className="font-display text-xl font-bold text-white group-hover:text-ac transition-colors">
                  {cat.name}
                </h2>
                {cat.description && (
                  <p className="text-sm text-muted mt-2 leading-relaxed">
                    {cat.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
