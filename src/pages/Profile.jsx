import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Calendar, Globe, Settings } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { getProfileByUsername } from '../services/profiles'
import { listAuthorPublishedArticles } from '../services/articles'
import { ArticleCard } from '../components/articles/ArticleCard'
import { Avatar } from '../components/ui/Avatar'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States'
import { formatDate, safeUrl } from '../utils/format'

export function Profile() {
  const { username } = useParams()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useDocumentMeta({
    title: profile ? `${profile.display_name || profile.username}` : 'Contributor Profile',
    description: profile?.bio || `Published articles by @${username} on Flat Earth.`,
  })

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    getProfileByUsername(username)
      .then(async (p) => {
        if (!active) return
        setProfile(p)
        if (p) {
          const rows = await listAuthorPublishedArticles(p.id)
          if (active) setArticles(rows)
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [username])

  if (loading) return <LoadingState message="LOCATING DOSSIER..." />
  if (error) return <div className="max-w-4xl mx-auto px-4 py-16"><ErrorState message={error} /></div>
  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20">
        <EmptyState
          badge="DOSSIER MISSING"
          title="Contributor not found."
          body={`No agent with username @${username} exists in the public archive.`}
          action={<Link to="/explore" className="fe-btn">Explore Archive</Link>}
        />
      </div>
    )
  }

  const website = safeUrl(profile.website_url)
  const isMe = user?.id === profile.id

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-10">
      <div className="fe-card p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <Avatar user={profile} size={96} />
        <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <h1 className="font-display text-3xl font-bold text-white">
              {profile.display_name || profile.username}
            </h1>
            {profile.role === 'admin' && (
              <span className="fe-badge fe-badge-yellow">ADMIN</span>
            )}
          </div>
          <p className="font-mono text-sm text-ac">@{profile.username}</p>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            {profile.bio || 'No biography filed yet.'}
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs font-mono text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Joined {formatDate(profile.created_at)}
            </span>
            <span>{articles.length} published article{articles.length === 1 ? '' : 's'}</span>
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-ac hover:underline"
              >
                <Globe className="w-3.5 h-3.5" /> Website
              </a>
            )}
          </div>
        </div>

        {isMe && (
          <Link to="/settings" className="fe-btn-ghost shrink-0">
            <Settings className="w-4 h-4" /> Edit Profile
          </Link>
        )}
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-bold text-white">
          Published Dispatches
        </h2>

        {articles.length === 0 ? (
          <EmptyState
            badge="NO PUBLICATIONS"
            title="Nothing published yet."
            body={`${profile.display_name || profile.username} hasn't released any public articles yet.`}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
