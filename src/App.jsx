import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { ErrorBoundary, LoadingState } from './components/ui/States'
import { Layout } from './components/layout/Layout'
import { Home } from './pages/Home'
import { Explore } from './pages/Explore'
import { Categories } from './pages/Categories'
import { Search } from './pages/Search'
import { Article } from './pages/Article'
import { Profile } from './pages/Profile'
import { Auth } from './pages/Auth'
import { Dashboard } from './pages/Dashboard'
import { Editor } from './pages/Editor'
import { Settings } from './pages/Settings'
import { Admin } from './pages/Admin'
import { About } from './pages/About'
import { NotFound } from './pages/NotFound'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingState message="VERIFYING SESSION..." />
  if (!user) return <Navigate to="/auth" replace />
  return children
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/explore" element={<Explore />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/article/:slug" element={<Article />} />
                  <Route path="/profile/:username" element={<Profile />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/about" element={<About />} />

                  <Route
                    path="/dashboard"
                    element={
                      <RequireAuth>
                        <Dashboard />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/editor"
                    element={
                      <RequireAuth>
                        <Editor />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/editor/:id"
                    element={
                      <RequireAuth>
                        <Editor />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <RequireAuth>
                        <Settings />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <RequireAuth>
                        <Admin />
                      </RequireAuth>
                    }
                  />

                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ErrorBoundary>
    </MotionConfig>
  )
}
