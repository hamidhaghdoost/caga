import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { DataProvider } from './lib/data'
import { ToastProvider, Loading } from './components/ui'
import { AppLayout } from './components/AppLayout'
import Welcome from './pages/Welcome'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Payments from './pages/Payments'
import Stats from './pages/Stats'
import Facts from './pages/Facts'
import Users from './pages/Users'
import Bars from './pages/Bars'
import Memories from './pages/Memories'
import Settings from './pages/Settings'
import { useEffect } from 'react'

const titles: Record<string, string> = {
  '/dashboard': 'My Dashboard',
  '/payments': 'Payments',
  '/stats': 'Stats',
  '/facts': 'Fun Facts',
  '/users': 'Users',
  '/bars': 'Bars',
  '/memories': 'Memories',
  '/login': 'Log in',
}

function TitleSync() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (pathname === '/') return // the welcome page sets its own title
    const t = pathname.startsWith('/settings') ? 'Settings' : titles[pathname]
    document.title = t ? `${t} - Cagatori` : 'Cagatori'
  }, [pathname])
  return null
}

function RequireAuth() {
  const { session, loading, profile } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />
  if (!profile) return <p className="p-6 text-sm text-red-500">Your account has no profile. Ask an admin to add you.</p>
  return (
    <DataProvider>
      <AppLayout />
    </DataProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <TitleSync />
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/login" element={<Login />} />
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/facts" element={<Facts />} />
            <Route path="/users" element={<Users />} />
            <Route path="/bars" element={<Bars />} />
            <Route path="/memories" element={<Memories />} />
            <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="/settings/:tab" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
