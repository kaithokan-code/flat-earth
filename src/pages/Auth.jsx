import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, LogIn, UserPlus } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { DiscLogo } from '../components/ui/DiscLogo'

export function Auth() {
  const [params] = useSearchParams()
  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'login'
  const [mode, setMode] = useState(initialMode) // 'login' | 'signup' | 'reset'
  const [form, setForm] = useState({ email: '', password: '', username: '' })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const { signIn, signUp, resetPassword, isConfigured } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  useDocumentMeta({
    title: mode === 'signup' ? 'Create Account' : mode === 'reset' ? 'Reset Password' : 'Sign In',
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'login') {
        await signIn({ email: form.email, password: form.password })
        notify('Clearance verified. Welcome back.', 'success')
        navigate('/dashboard')
      } else if (mode === 'signup') {
        const res = await signUp({
          email: form.email,
          password: form.password,
          username: form.username,
        })
        if (res.session) {
          notify('Account created. Welcome to the edge.', 'success')
          navigate('/dashboard')
        } else {
          setMessage('Check your email to confirm your account before signing in.')
          notify('Confirmation link sent to your inbox.', 'info')
        }
      } else {
        await resetPassword(form.email)
        setMessage('Password reset instructions sent if an account exists for that email.')
        notify('Reset instructions transmitted.', 'info')
      }
    } catch (err) {
      notify(err.message || 'Authentication error.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="fe-card p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <DiscLogo size={54} />
          </div>
          <span className="fe-badge fe-badge-cyan">
            {mode === 'signup'
              ? 'NEW CONTRIBUTOR'
              : mode === 'reset'
                ? 'ACCESS RECOVERY'
                : 'IDENTITY CHECK'}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white pt-1">
            {mode === 'signup'
              ? 'Join Flat Earth'
              : mode === 'reset'
                ? 'Reset your password'
                : 'Sign in to your desk'}
          </h1>
          <p className="text-xs font-mono text-muted">
            {mode === 'signup'
              ? 'Publish stories on any subject. No tin foil required.'
              : 'THE ALGORITHM IS WATCHING.'}
          </p>
        </div>

        {!isConfigured && (
          <div className="p-3 rounded-xl border border-warn/40 bg-warn/10 text-xs text-warn">
            Supabase environment variables are missing. Add VITE_SUPABASE_URL and
            VITE_SUPABASE_ANON_KEY to your .env.local file.
          </div>
        )}

        {message && (
          <div className="p-3 rounded-xl border border-ac/40 bg-ac/10 text-sm text-ac">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-username" className="fe-label">
                Username
              </label>
              <input
                id="auth-username"
                className="fe-input"
                type="text"
                required
                minLength={3}
                maxLength={32}
                placeholder="night_owl"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="fe-label">
              Email Address
            </label>
            <input
              id="auth-email"
              className="fe-input"
              type="email"
              required
              autoComplete="email"
              placeholder="agent@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="fe-label">
                Password
              </label>
              <input
                id="auth-password"
                className="fe-input"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="At least 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
          )}

          <button type="submit" disabled={busy || !isConfigured} className="fe-btn w-full py-2.5">
            {mode === 'login' && <LogIn className="w-4 h-4" />}
            {mode === 'signup' && <UserPlus className="w-4 h-4" />}
            {mode === 'reset' && <KeyRound className="w-4 h-4" />}
            {busy
              ? 'Verifying...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'reset'
                  ? 'Send Reset Link'
                  : 'Sign In'}
          </button>
        </form>

        <div className="pt-4 border-t border-line flex flex-col gap-2 text-center text-sm">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => { setMode('signup'); setMessage('') }}
                className="text-ac hover:underline"
              >
                New here? Create an account
              </button>
              <button
                type="button"
                onClick={() => { setMode('reset'); setMessage('') }}
                className="text-xs text-muted hover:text-ink"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => { setMode('login'); setMessage('') }}
              className="text-ac hover:underline"
            >
              Already have an account? Sign in
            </button>
          )}
          <Link to="/" className="text-xs font-mono text-muted hover:text-ink mt-1">
            ← Return to publication
          </Link>
        </div>
      </div>
    </div>
  )
}
