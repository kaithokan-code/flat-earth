import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PenLine,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { DiscLogo } from '../ui/DiscLogo'
import { Avatar } from '../ui/Avatar'
import { pickNotice } from '../../utils/humor'

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore' },
  { to: '/categories', label: 'Categories' },
  { to: '/about', label: 'About' },
]

export function Layout() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const menuRef = useRef(null)

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchTerm.trim()
    setMobileOpen(false)
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`)
    else navigate('/search')
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      setMenuOpen(false)
      setMobileOpen(false)
      notify('Session terminated. You are now invisible.', 'info')
      navigate('/')
    } catch (err) {
      notify(err.message || 'Could not sign out.', 'error')
    }
  }

  const notice = pickNotice(new Date().getMinutes())

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col relative">
      {/* Subtle atmospheric scanlines */}
      <div className="scanlines fixed inset-0 z-0 opacity-60" aria-hidden="true" />

      {/* Classified status ticker */}
      <div className="relative z-20 border-b border-line/80 bg-[#080808]">
        <div className="max-w-6xl mx-auto px-4 py-1.5 flex items-center justify-between text-[10px] font-mono tracking-[0.14em] uppercase text-muted">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-ac animate-pulse" />
            {notice}
          </span>
          <span className="hidden sm:inline text-muted/80">
            OPEN PUBLICATION // NO CLEARANCE REQUIRED
          </span>
        </div>
      </div>

      {/* Main sticky header */}
      <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <DiscLogo size={32} />
            <div className="leading-none">
              <span className="font-display font-bold text-lg tracking-tight text-white group-hover:text-ac transition-colors">
                FLAT EARTH
              </span>
              <span className="hidden sm:block font-mono text-[9px] tracking-[0.2em] text-muted uppercase mt-0.5">
                DISPATCH ARCHIVE
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-4" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-[0.1em] transition-colors ${
                    isActive
                      ? 'text-ac bg-ac/10 border border-ac/30'
                      : 'text-muted hover:text-white border border-transparent'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex-1" />

          {/* Desktop Search */}
          <form onSubmit={handleSearch} className="hidden lg:flex items-center relative">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 pointer-events-none" />
            <input
              type="search"
              aria-label="Search articles"
              placeholder="Search archive..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-surface border border-line focus:border-ac rounded-full pl-9 pr-3 py-1.5 text-xs text-ink placeholder:text-muted/70 outline-none w-44 focus:w-56 transition-all"
            />
          </form>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                <Link to="/editor" className="fe-btn py-1.5 px-3 text-xs">
                  <PenLine className="w-3.5 h-3.5" />
                  Write
                </Link>
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-expanded={menuOpen}
                    aria-label="Account menu"
                    className="flex items-center gap-2 rounded-full border border-line bg-surface hover:border-ac/50 p-1 pr-2.5 transition-colors"
                  >
                    <Avatar user={profile} size={28} />
                    <span className="text-xs font-medium text-ink max-w-[100px] truncate">
                      {profile?.display_name || profile?.username || 'Agent'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-muted" />
                  </button>

                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-2 w-56 fe-card bg-surface/95 backdrop-blur-md p-1.5 shadow-xl"
                      >
                        <div className="px-3 py-2 border-b border-line mb-1">
                          <p className="text-xs font-semibold text-white truncate">
                            {profile?.display_name || profile?.username}
                          </p>
                          <p className="text-[11px] font-mono text-muted truncate">
                            @{profile?.username || 'user'}
                          </p>
                        </div>
                        <Link
                          to="/dashboard"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink hover:bg-elevated hover:text-ac"
                        >
                          <LayoutDashboard className="w-4 h-4" /> Dashboard
                        </Link>
                        {profile?.username && (
                          <Link
                            to={`/profile/${profile.username}`}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink hover:bg-elevated hover:text-ac"
                          >
                            <User className="w-4 h-4" /> Public Profile
                          </Link>
                        )}
                        <Link
                          to="/settings"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink hover:bg-elevated hover:text-ac"
                        >
                          <Settings className="w-4 h-4" /> Settings
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-warn hover:bg-elevated"
                          >
                            <Shield className="w-4 h-4" /> Admin Console
                          </Link>
                        )}
                        <div className="border-t border-line mt-1 pt-1">
                          <button
                            type="button"
                            onClick={handleSignOut}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-danger hover:bg-danger/10"
                          >
                            <LogOut className="w-4 h-4" /> Sign out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <>
                <Link to="/auth" className="fe-btn-ghost py-1.5 px-3 text-xs">
                  Sign in
                </Link>
                <Link to="/auth?mode=signup" className="fe-btn py-1.5 px-3 text-xs">
                  Join archive
                </Link>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex md:hidden items-center gap-2">
            <Link
              to="/search"
              aria-label="Search"
              className="p-2 rounded-lg border border-line bg-surface text-muted hover:text-ac"
            >
              <Search className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="p-2 rounded-lg border border-line bg-surface text-ink"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-line bg-surface"
            >
              <div className="px-4 py-4 space-y-3">
                <form onSubmit={handleSearch} className="relative">
                  <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    placeholder="Search archive..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="fe-input pl-9"
                  />
                </form>

                <div className="grid grid-cols-2 gap-2">
                  {NAV_ITEMS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `px-3 py-2.5 rounded-lg text-xs font-mono uppercase tracking-[0.08em] text-center border ${
                          isActive
                            ? 'text-ac border-ac/40 bg-ac/10'
                            : 'text-ink border-line bg-elevated'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>

                <div className="border-t border-line pt-3 flex flex-col gap-2">
                  {user ? (
                    <>
                      <Link
                        to="/editor"
                        onClick={() => setMobileOpen(false)}
                        className="fe-btn w-full"
                      >
                        <PenLine className="w-4 h-4" /> Write Article
                      </Link>
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          to="/dashboard"
                          onClick={() => setMobileOpen(false)}
                          className="fe-btn-ghost w-full"
                        >
                          Dashboard
                        </Link>
                        <Link
                          to="/settings"
                          onClick={() => setMobileOpen(false)}
                          className="fe-btn-ghost w-full"
                        >
                          Settings
                        </Link>
                      </div>
                      {profile?.username && (
                        <Link
                          to={`/profile/${profile.username}`}
                          onClick={() => setMobileOpen(false)}
                          className="fe-btn-ghost w-full"
                        >
                          Public Profile
                        </Link>
                      )}
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMobileOpen(false)}
                          className="fe-btn-ghost w-full text-warn"
                        >
                          <Shield className="w-4 h-4" /> Admin Console
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="fe-btn-danger w-full"
                      >
                        Sign out
                      </button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        to="/auth"
                        onClick={() => setMobileOpen(false)}
                        className="fe-btn-ghost w-full"
                      >
                        Sign in
                      </Link>
                      <Link
                        to="/auth?mode=signup"
                        onClick={() => setMobileOpen(false)}
                        className="fe-btn w-full"
                      >
                        Join archive
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main page content */}
      <main className="relative z-10 flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-line bg-[#080808] mt-20">
        <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="sm:col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <DiscLogo size={30} />
              <span className="font-display font-bold text-lg text-white">FLAT EARTH</span>
            </Link>
            <p className="text-sm text-muted mt-3 max-w-md leading-relaxed">
              An independent, general-purpose digital publication wrapped in classified-file
              aesthetics. Publish essays, tech guides, culture pieces, fiction, or whatever
              you found on the edge of the internet.
            </p>
            <p className="font-mono text-[11px] text-ac/80 mt-3 uppercase tracking-[0.12em]">
              CLASSIFIED — AVAILABLE TO EVERYONE.
            </p>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.12em] text-white mb-3">
              Archive
            </h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link to="/explore" className="hover:text-ac transition-colors">Explore</Link></li>
              <li><Link to="/categories" className="hover:text-ac transition-colors">Categories</Link></li>
              <li><Link to="/search" className="hover:text-ac transition-colors">Search</Link></li>
              <li><Link to="/about" className="hover:text-ac transition-colors">About</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-xs uppercase tracking-[0.12em] text-white mb-3">
              Contributors
            </h4>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link to="/editor" className="hover:text-ac transition-colors">Write an Article</Link></li>
              <li><Link to="/dashboard" className="hover:text-ac transition-colors">Dashboard</Link></li>
              <li><Link to="/auth?mode=signup" className="hover:text-ac transition-colors">Create Account</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line/70">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted font-mono">
            <span>© {new Date().getFullYear()} FLAT EARTH — OWNED &amp; CREATED BY KAITHO</span>
            <span>NO SATELLITES WERE HARMED.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
