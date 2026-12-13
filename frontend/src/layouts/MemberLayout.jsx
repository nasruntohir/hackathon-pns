import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingBag,
  Gift,
  UserRound,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronRight,
  Crown,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import {
  clearSession,
  getMe,
  getCachedMember,
  hasSession,
  updateCachedMember,
} from '../pages/service/memberService'

const navigation = [
  {
    label: 'Overview',
    path: '/member/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Scan QR',
    path: '/member/scan',
    icon: QrCode,
  },
  {
    label: 'Menu Online',
    path: '/member/menu',
    icon: UtensilsCrossed,
  },
  {
    label: 'Riwayat Pesanan',
    path: '/member/orders',
    icon: ShoppingBag,
  },
  {
    label: 'Benefit & Reward',
    path: '/member/benefits',
    icon: Gift,
  },
  {
    label: 'Profil Saya',
    path: '/member/profile',
    icon: UserRound,
  },
]

const defaultMember = {
  name: 'Farras Ghalyandra',
  email: 'member@birona.id',
  phone: '',
  tier: 'Bronze Member',
  points: 0,
  profilePhoto: '',
}

function getMemberData() {
  return {
    ...defaultMember,
    ...(getCachedMember() || {}),
  }
}

const tierStyles = {
  Bronze: {
    color: 'text-[#d8a47d]',
    background: 'bg-[#d8a47d]/15',
  },
  Silver: {
    color: 'text-[#c6d1df]',
    background: 'bg-[#c6d1df]/15',
  },
  Gold: {
    color: 'text-[#e6c77f]',
    background: 'bg-[#d7b56d]/15',
  },
  Platinum: {
    color: 'text-[#c5d3e8]',
    background: 'bg-[#c5d3e8]/15',
  },
}

function getTierByPoints(points) {
  if (points >= 3000) return { name: 'Platinum', ...tierStyles.Platinum }
  if (points >= 2500) return { name: 'Gold', ...tierStyles.Gold }
  if (points >= 1000) return { name: 'Silver', ...tierStyles.Silver }
  return { name: 'Bronze', ...tierStyles.Bronze }
}

function getTierByName(name) {
  const normalized = String(name || '')
    .replace(/\s*member$/i, '')
    .trim()

  if (tierStyles[normalized]) {
    return { name: normalized, ...tierStyles[normalized] }
  }

  return getTierByPoints(0)
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || 'MB'
}

export default function MemberLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [member, setMember] = useState(getMemberData)

  const location = useLocation()
  const navigate = useNavigate()

  const currentPage =
    navigation.find((item) => item.path === location.pathname)?.label ||
    (location.pathname === '/member/checkout'
      ? 'Checkout'
      : location.pathname === '/member/order-success'
        ? 'Pesanan Berhasil'
        : 'Member Area')

  const memberName = member.name || 'Member BIRONA'

  const memberPoints = Math.max(
    0,
    Number(member.points_balance ?? member.points ?? 0) || 0
  )

  const currentTier = member.tier
    ? getTierByName(member.tier)
    : getTierByPoints(memberPoints)
  const memberInitials = getInitials(memberName)

  useEffect(() => {
    let active = true

    if (!hasSession()) {
      const redirect = encodeURIComponent(
        `${location.pathname}${location.search}`
      )
      navigate(`/member/login?redirect=${redirect}`, { replace: true })
      return () => {
        active = false
      }
    }

    setSidebarOpen(false)

    getMe()
      .then((latest) => {
        if (!active) return

        const mergedMember = {
          ...defaultMember,
          ...latest,
          points: latest.points_balance,
          profilePhoto:
            latest.profile_photo_url || getMemberData().profilePhoto || '',
        }

        setMember(mergedMember)
        updateCachedMember(mergedMember)
      })
      .catch((error) => {
        if (!active) return

        if (error.response?.status === 401) {
          clearSession()
          const redirect = encodeURIComponent(
            `${location.pathname}${location.search}`
          )
          navigate(`/member/login?redirect=${redirect}`, { replace: true })
        }
      })

    return () => {
      active = false
    }
  }, [location.pathname, location.search, navigate])

  useEffect(() => {
    const syncMember = () => {
      setMember(getMemberData())
    }

    window.addEventListener('storage', syncMember)
    window.addEventListener('birona_member_updated', syncMember)

    return () => {
      window.removeEventListener('storage', syncMember)
      window.removeEventListener('birona_member_updated', syncMember)
    }
  }, [])

  const handleLogout = () => {
    clearSession()
    navigate('/member/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-[#172b4d]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[#07172d]/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-[#102b50] text-white transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="flex h-[82px] items-center justify-between border-b border-white/10 px-7">
          <Link to="/member/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d7b56d] text-[#102b50]">
              <Crown size={22} strokeWidth={2.2} />
            </div>

            <div>
              <h1 className="text-[21px] font-extrabold tracking-[0.16em]">
                BIRONA
              </h1>
              <p className="text-[9px] font-semibold tracking-[0.24em] text-[#d7b56d]">
                MEMBER EXPERIENCE
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Member Profile */}
        <div className="mx-5 mt-7 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d7b56d]/40 bg-[#d7b56d] text-sm font-bold text-[#102b50]">
              {member.profilePhoto ? (
                <img
                  src={member.profilePhoto}
                  alt={memberName}
                  className="h-full w-full object-cover"
                />
              ) : (
                memberInitials
              )}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {memberName}
              </p>

              <div className="mt-1 flex items-center gap-1.5">
                <Crown
                  size={12}
                  className={currentTier.color}
                />

                <span className={`text-[11px] font-medium ${currentTier.color}`}>
                  {currentTier.name} Member
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-[10px] text-white/45">
              Poin Membership
            </span>

            <span className="text-[11px] font-bold text-[#e6c77f]">
              {memberPoints.toLocaleString('id-ID')} Poin
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-5 pt-8">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
            Member Menu
          </p>

          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-medium transition-all ${
                      isActive
                        ? 'bg-[#d7b56d] text-[#102b50] shadow-lg shadow-black/10'
                        : 'text-white/65 hover:bg-white/[0.08] hover:text-white'
                    }`
                  }
                >
                  <Icon size={18} strokeWidth={1.9} />

                  <span>{item.label}</span>

                  <ChevronRight
                    size={15}
                    className="ml-auto opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-70"
                  />
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* Bottom Card */}
        <div className="mx-5 mt-auto mb-5 rounded-2xl border border-[#d7b56d]/20 bg-gradient-to-br from-[#d7b56d]/15 to-transparent p-4">
          <div className="mb-2 flex items-center gap-2 text-[#e6c77f]">
            <Sparkles size={16} />
            <span className="text-xs font-bold">
              Member Privilege
            </span>
          </div>

          <p className="text-xs leading-relaxed text-white/60">
            Nikmati berbagai keuntungan eksklusif sebagai bagian dari BIRONA.
          </p>

          <Link
            to="/member/benefits"
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#e6c77f] hover:text-white"
          >
            Lihat benefit <ChevronRight size={14} />
          </Link>
        </div>

        {/* Logout */}
        <div className="border-t border-white/10 p-5">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-white/60 transition hover:bg-red-400/10 hover:text-red-300"
          >
            <LogOut size={18} />
            Keluar dari akun
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="min-h-screen lg:pl-[270px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2.5 text-[#102b50] hover:bg-slate-50 lg:hidden"
            >
              <Menu size={19} />
            </button>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                BIRONA / MEMBER
              </p>

              <h2 className="mt-0.5 text-base font-bold text-[#102b50] sm:text-lg">
                {currentPage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              aria-label="Notifikasi"
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-[#102b50]"
            >
              <Bell size={19} />

              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#d7b56d]" />
            </button>

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#102b50] text-xs font-bold text-[#e6c77f]">
                {member.profilePhoto ? (
                  <img
                    src={member.profilePhoto}
                    alt={memberName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  memberInitials
                )}
              </div>

              <div className="hidden sm:block">
                <p className="max-w-[150px] truncate text-xs font-bold text-[#102b50]">
                  {memberName}
                </p>

                <p className={`text-[10px] ${currentTier.color}`}>
                  {currentTier.name} Member
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1600px] p-5 sm:p-8 lg:p-10">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200/80 px-5 py-5 text-center text-[11px] text-slate-400 sm:px-8">
          © {new Date().getFullYear()} BIRONA Member Experience. All rights reserved.
        </footer>
      </div>
    </div>
  )
}
