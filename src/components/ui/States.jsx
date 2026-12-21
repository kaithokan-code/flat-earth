import { Component } from 'react'
import { AlertTriangle, Radio } from 'lucide-react'
import { DiscLogo } from './DiscLogo'

export function LoadingState({ message = 'THE TRUTH IS LOADING...' }) {
  return (
    <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
      <DiscLogo size={54} />
      <p className="font-mono text-xs tracking-[0.2em] text-ac uppercase animate-pulse">
        {message}
      </p>
    </div>
  )
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="fe-card overflow-hidden">
          <div className="fe-skeleton h-44 rounded-none" />
          <div className="p-5 space-y-3">
            <div className="fe-skeleton h-3 w-24" />
            <div className="fe-skeleton h-5 w-4/5" />
            <div className="fe-skeleton h-3 w-full" />
            <div className="fe-skeleton h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ badge = 'ARCHIVE QUIET', title, body, action }) {
  return (
    <div className="fe-card p-10 md:p-14 text-center max-w-xl mx-auto">
      <div className="inline-flex items-center gap-2 fe-badge fe-badge-cyan mb-4">
        <Radio className="w-3.5 h-3.5" />
        <span>{badge}</span>
      </div>
      <h3 className="font-display text-2xl font-bold text-white">{title}</h3>
      {body && <p className="text-muted text-sm mt-2 leading-relaxed">{body}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Transmission interrupted', message, onRetry }) {
  return (
    <div className="fe-card p-8 text-center max-w-lg mx-auto border-danger/30">
      <div className="inline-flex items-center gap-2 fe-badge fe-badge-red mb-3">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>SIGNAL ERROR</span>
      </div>
      <h3 className="font-display text-xl font-bold text-white">{title}</h3>
      {message && <p className="text-sm text-muted mt-2">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="fe-btn-ghost mt-5">
          Retry connection
        </button>
      )}
    </div>
  )
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error.' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg text-ink grid place-items-center p-6">
          <ErrorState
            title="The observatory encountered an anomaly."
            message={this.state.message}
            onRetry={() => window.location.reload()}
          />
        </div>
      )
    }
    return this.props.children
  }
}
