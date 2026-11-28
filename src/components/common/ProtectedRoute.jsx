import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export default function ProtectedRoute({ children, role }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  // Wait for the saved session to load, otherwise a page refresh would bounce the user to /login.
  if (!ready) return <p className="py-24 text-center font-bold text-espresso/60">Checking your session…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}
