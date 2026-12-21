import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Compass,
  Mail,
  PenLine,
  Radio,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import {
  listCategories,
  listPublishedArticles,
  subscribeNewsletter,
} from '../services/articles'
import { ArticleCard } from '../components/articles/ArticleCard'
import { DiscLogo } from '../components/ui/DiscLogo'
import { Starfield } from '../components/ui/Starfield'
import { EmptyState, ErrorState, SkeletonGrid } from '../components/ui/States'
import { EMPTY_COPY } from '../utils/humor'

export function Home() {
  const { user } = useAuth()
  const { notify } = useToast()
  useDocumentMeta({
    title: '',
    description:
      'FLAT EARTH — A general-purpose digital publication wrapped in classified-file aesthetics.',
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [featured, setFeatured] = useState(null)
  const [latest, setLatest] = useState([])
  const [trending, setTrending] = useState([])
  const [picks, setPicks] = useState([])
  const [categories, setCategories] = useState([])
  const [email, setEmail] = useState('')
  const [subBusy, setSubBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [featRes, latestRes, trendRes, pickRes, cats] = await Promise.all([
        listPublishedArticles({ featuredOnly: true, limit: 1 }),
        listPublishedArticles({ sort: 'latest', limit: 6 }),
        listPublishedArticles({ sort: 'popular', limit: 3 }),
        listPublishedArticles({ editorsPickOnly: true, limit: 3 }),
        listCategories(),
      ])

      const fallbackFeatured = featRes.items[0] || latestRes.items[0] || null
      setFeatured(fallbackFeatured)
      setLatest(
        fallbackFeatured
          ? latestRes.items.filter((a) => a.id !== fallbackFeatured.id)
          : latestRes.items
      )
      setTrending(trendRes.items)
      setPicks(pickRes.items)
      setCategories(cats)
    } catch (err) {
      setError(err.message || 'Could not load publications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSubscribe = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubBusy(true)
    try {
      const res = await subscribeNewsletter(email)
      if (res.alreadySubscribed) {
        notify('You are already on the transmission list.', 'info')
      } else {
        notify('Signal confirmed. You are subscribed to dispatches.', 'success')
      }
      setEmail('')
    } catch (err) {
      notify(err.message || 'Could not subscribe right now.', 'error')
    } finally {
      setSubBusy(false)
    }
  }

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-line">
        <Starfield density={95} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(34,211,238,0.14),transparent_60%)]"
        />

        <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col items-center"
          >
            <DiscLogo size={96} />
            <span className="fe-badge fe-badge-cyan mt-6">
              <Radio className="w-3 h-3" />
              CLASSIFIED — AVAILABLE TO EVERYONE
            </span>

            <h1
              className="font-display text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white mt-5 max-w-4xl leading-[1.05]"
              style={{ textShadow: '0 0 36px rgba(34,211,238,0.2)' }}
            >
              Dispatches from the Edge of the Internet.
            </h1>

            <p className="text-muted text-base sm:text-lg max-w-2xl mt-5 leading-relaxed">
              An open digital publication for curious minds. Write about technology, design,
              science, culture, history, essays, or anything worth reading — wrapped in a
              suspiciously serious interface.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
              <Link to="/explore" className="fe-btn px-6 py-3">
                <Compass className="w-4 h-4" />
                Explore Archive
              </Link>
              <Link
                to={user ? '/editor' : '/auth?mode=signup'}
                className="fe-btn-ghost px-6 py-3"
              >
                <PenLine className="w-4 h-4" />
                {user ? 'Write an Article' : 'Become a Contributor'}
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 space-y-16">
        {loading ? (
          <SkeletonGrid count={6} />
        ) : error ? (
          <ErrorState
            title="Could not reach the archive"
            message={error}
            onRetry={load}
          />
        ) : !featured && latest.length === 0 ? (
          <EmptyState
            badge={EMPTY_COPY.articles.badge}
            title={EMPTY_COPY.articles.title}
            body={EMPTY_COPY.articles.body}
            action={
              <Link
                to={user ? '/editor' : '/auth?mode=signup'}
                className="fe-btn"
              >
                <PenLine className="w-4 h-4" />
                Publish the first article
              </Link>
            }
          />
        ) : (
          <>
            {/* Featured Article */}
            {featured && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-warn">
                    // FEATURED TRANSMISSION
                  </span>
                </div>
                <ArticleCard article={featured} featured />
              </section>
            )}

            {/* Latest Publications */}
            {latest.length > 0 && (
              <section className="space-y-6">
                <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ac">
                      // NEWLY DECLASSIFIED
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                      Latest Publications
                    </h2>
                  </div>
                  <Link
                    to="/explore"
                    className="text-xs font-mono uppercase tracking-[0.1em] text-ac hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {latest.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              </section>
            )}

            {/* Editor's Picks */}
            {picks.length > 0 && (
              <section className="space-y-6">
                <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-warn inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> EDITOR&apos;S PICKS
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                      Worth Your Clearance
                    </h2>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {picks.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              </section>
            )}

            {/* Trending */}
            {trending.length > 0 && (
              <section className="space-y-6">
                <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ac inline-flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" /> HIGH SIGNAL
                    </span>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                      Trending Dispatches
                    </h2>
                  </div>
                  <Link
                    to="/explore?sort=trending"
                    className="text-xs font-mono uppercase tracking-[0.1em] text-ac hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    More <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {trending.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Categories Strip */}
        {categories.length > 0 && (
          <section className="space-y-5">
            <div className="flex items-end justify-between gap-4 border-b border-line pb-3">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  // DEPARTMENTS
                </span>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Browse by Category
                </h2>
              </div>
              <Link
                to="/categories"
                className="text-xs font-mono uppercase tracking-[0.1em] text-ac hover:underline inline-flex items-center gap-1 shrink-0"
              >
                All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="fe-card fe-card-hover px-4 py-2 text-sm text-ink hover:text-ac font-medium"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Newsletter Section (real Supabase newsletter_subscribers table) */}
        <section className="fe-card p-8 md:p-12 bg-gradient-to-br from-[#07191f] via-surface to-surface border-ac/25">
          <div className="max-w-xl mx-auto text-center">
            <span className="fe-badge fe-badge-cyan mb-4">
              <Mail className="w-3 h-3" /> WEEKLY TRANSMISSION
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Receive leaked essays in your inbox.
            </h2>
            <p className="text-sm text-muted mt-2 leading-relaxed">
              No spam, no tracking beacons, no weird pyramid schemes. Just the best articles
              published on Flat Earth.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto"
            >
              <input
                type="email"
                required
                aria-label="Email address"
                placeholder="agent@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="fe-input flex-1"
              />
              <button type="submit" disabled={subBusy} className="fe-btn shrink-0">
                {subBusy ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}
