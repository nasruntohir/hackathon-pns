import { Navigate, useLocation } from 'react-router-dom'
import { getSession, homePathFor } from '../../pages/auth/birona-auth'

// Pembungkus rute: hanya peran di `allow` yang boleh masuk.
// Belum login -> ke /select-role. Salah peran -> dikembalikan ke halaman perannya sendiri.
export default function RequireRole({ allow, children }) {
  const location = useLocation()
  const session = getSession()

  if (!session?.user) {
    return <Navigate to="/select-role" replace state={{ from: location.pathname }} />
  }
  if (!allow.includes(session.user.role)) {
    return <Navigate to={homePathFor(session.user.role)} replace />
  }
  return children
}