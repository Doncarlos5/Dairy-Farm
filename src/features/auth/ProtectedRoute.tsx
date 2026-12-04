import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export function ProtectedRoute() {
  const { session, loading, isRecovering } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sky-600">
        Loading application...
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  // If they are in recovery mode, force them to the settings page
  // and block them from seeing the dashboard or any other page.
  if (isRecovering && location.pathname !== '/settings') {
    return <Navigate to="/settings" replace />
  }

  return <Outlet />
}