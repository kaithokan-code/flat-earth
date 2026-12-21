import { Link } from 'react-router-dom'
import { DiscLogo } from '../components/ui/DiscLogo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'

export function NotFound() {
  useDocumentMeta({ title: '404 — Signal Lost' })

  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="flex justify-center">
        <DiscLogo size={80} />
      </div>
      <span className="fe-badge fe-badge-red">ERROR 404 // REDACTED</span>
      <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
        You reached the edge.
      </h1>
      <p className="text-muted leading-relaxed">
        The page you requested either fell off the map or never cleared review.
        Head back to safer coordinates.
      </p>
      <div className="pt-3 flex justify-center gap-3">
        <Link to="/" className="fe-btn">Return Home</Link>
        <Link to="/explore" className="fe-btn-ghost">Explore Archive</Link>
      </div>
    </div>
  )
}
