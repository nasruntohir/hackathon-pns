import { useEffect } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Radar,
  ShoppingCart,
  UserRound,
  UtensilsCrossed,
} from 'lucide-react'

import DashboardLayout from './DashboardLayout'
import { clearSession, getMe, hasSession } from '../pages/service/memberService'

const bottomNav = [
  { label: 'Home', path: '/member/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Menu', path: '/member/menu', icon: UtensilsCrossed },
  { label: 'Keranjang', path: '/member/cart', icon: ShoppingCart },
  { label: 'Lacak', path: '/member/tracking', icon: Radar },
  { label: 'Profil', path: '/member/profile', icon: UserRound },
]

// Member memakai shell dashboard yang sama dengan Manager dan Karyawan
// (sidebar, topbar, dan gelombang dekoratif) agar tampilan konsisten.
// Di mobile ditambah bottom navigation supaya terasa seperti aplikasi,
// sementara di desktop konten dibatasi lebarnya agar tetap rapi.
export default function MemberLayout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!hasSession()) {
      const redirect = encodeURIComponent(
        `${location.pathname}${location.search}`
      )
      navigate(`/member/login?redirect=${redirect}`, { replace: true })
      return
    }

    getMe().catch((error) => {
      if (error.response?.status === 401) {
        clearSession()
        const redirect = encodeURIComponent(
          `${location.pathname}${location.search}`
        )
        navigate(`/member/login?redirect=${redirect}`, { replace: true })
      }
    })
  }, [location.pathname, location.search, navigate])

  return (
    <DashboardLayout role="member">
      <div className="mx-auto w-full max-w-[1180px] pb-20 lg:pb-0">
        {children}
      </div>

      <nav
        aria-label="Navigasi member"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(28,20,99,0.06)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {bottomNav.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[9px] font-bold transition ${
                    isActive
                      ? 'text-[#40369d]'
                      : 'text-slate-400 hover:text-slate-600'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                        isActive ? 'bg-[#c7c2f4]/35' : ''
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    {item.label}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </DashboardLayout>
  )
}
