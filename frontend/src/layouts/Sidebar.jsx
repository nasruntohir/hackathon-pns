import { NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Calculator,
  CalendarDays,
  ChartColumn,
  Clipboard,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  QrCode,
  Radar,
  ShoppingCart,
  SquarePen,
  UtensilsCrossed,
  Gift,
  UserPlus,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { LogoMark } from '../pages/auth/AuthParts'
import { logout } from '../pages/auth/birona-auth'
import { clearSession, getCachedMember } from '../pages/service/memberService'

const managerMenu = [
  { label: 'Dashboard', path: '/manager', icon: LayoutDashboard },
  { label: 'Atur Shift', path: '/manager/shift', icon: CalendarDays },
  { label: 'Kelola Karyawan', path: '/manager/employees', icon: UserPlus },
  { label: 'Kehadiran', path: '/manager/attendance', icon: Users },
  { label: 'SOP', path: '/manager/sop', icon: Clipboard },
  { label: 'Input Stok', path: '/manager/input-stock', icon: SquarePen },
  { label: 'Lihat Stok', path: '/manager/stock', icon: Archive },
  { label: 'Manajemen Menu', path: '/manager/menu', icon: ShoppingCart },
  { label: 'Pesanan Online', path: '/manager/orders', icon: ClipboardList },
  { label: 'Laporan', path: '/manager/reports', icon: ChartColumn },
  { label: 'Keuangan', path: '/manager/finance', icon: Wallet },
  { label: 'HPP', path: '/manager/hpp', icon: Calculator },
]

const employeeMenu = [
  { label: 'Dashboard', path: '/employee', icon: LayoutDashboard },
  { label: 'Absen', path: '/employee/attendance', icon: CalendarDays },
  { label: 'SOP', path: '/employee/sop', icon: Clipboard },
  { label: 'Konfirmasi Pesanan', path: '/employee/orders', icon: ClipboardList },
  { label: 'Manajemen Menu', path: '/employee/menu', icon: ShoppingCart },
  { label: 'Input Stok', path: '/employee/input-stock', icon: SquarePen },
  { label: 'Lihat Stok', path: '/employee/stock', icon: Archive },
]

const memberMenu = [
  { label: 'Dashboard', path: '/member/dashboard', icon: LayoutDashboard },
  { label: 'Menu Online', path: '/member/menu', icon: UtensilsCrossed },
  { label: 'Keranjang', path: '/member/cart', icon: ShoppingCart },
  { label: 'Riwayat Pesanan', path: '/member/orders', icon: ClipboardList },
  { label: 'Lacak Pesanan', path: '/member/tracking', icon: Radar },
  { label: 'Benefit & Reward', path: '/member/benefits', icon: Gift },
  { label: 'Scan QR', path: '/member/scan', icon: QrCode },
  { label: 'Profil Saya', path: '/member/profile', icon: UserRound },
]

const glassBtn =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white'

export default function Sidebar({
  role = 'manager',
  collapsed = false,
  setCollapsed,
  mobile = false,
  onClose,
}) {
  const navigate = useNavigate()
  const isManager = role === 'manager'
  const isMember = role === 'member'
  const menu = isManager ? managerMenu : isMember ? memberMenu : employeeMenu
  const roleLabel = isManager ? 'Manager' : isMember ? 'Member' : 'Karyawan'
  const workspaceLabel = isManager
    ? 'Management Workspace'
    : isMember
      ? 'Member Workspace'
      : 'Employee Workspace'
  const member = isMember ? getCachedMember() : null
  const compact = collapsed && !mobile

  async function handleLogout() {
    if (isMember) {
      clearSession()
      navigate('/member/login', { replace: true })
      return
    }

    await logout()
    navigate('/', { replace: true })
  }

  return (
    <motion.aside
      initial={false}
      animate={{ width: mobile ? 288 : compact ? 84 : 280 }}
      transition={{ width: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } }}
      className={`font-body ${
        mobile ? 'h-[100dvh]' : 'h-full'
      } relative flex shrink-0 flex-col overflow-hidden bg-[linear-gradient(180deg,#201670_0%,#2f209a_50%,#4327c6_100%)] text-white shadow-[6px_0_20px_rgba(28,20,99,0.25)]`}
    >
      {/* Logo + tombol collapse */}
      <div className={`flex shrink-0 items-center px-5 pt-6 ${compact ? 'flex-col gap-4' : 'justify-between'}`}>
        <div className="flex items-center gap-2.5">
          <LogoMark className="h-9 w-10 shrink-0 text-white" />
          {!compact && <span className="text-xl font-bold tracking-wide">BIRONA</span>}
        </div>

        {mobile ? (
          <button type="button" onClick={onClose} aria-label="Tutup menu" className={glassBtn}>
            <X size={18} />
          </button>
        ) : (
          setCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              className={glassBtn}
            >
              {collapsed ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
            </button>
          )
        )}
      </div>

      {/* Workspace */}
      <div className="shrink-0 px-4 pb-2 pt-6">
        {!compact ? (
          <div className="relative rounded-xl border border-white/10 bg-gradient-to-r from-white/[0.04] to-white/[0.16] px-4 py-3 shadow-[0_4px_10px_rgba(0,0,0,0.25)]">
            <span className="absolute right-4 top-3 h-2.5 w-2.5 rounded-full bg-[#7cf514] shadow-[0_0_8px_#7cf514]" />
            <p className="text-[10px] font-semibold tracking-wider text-white/90">WORKSPACE</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10">
                <UserRound size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">
                  {isMember ? member?.name || 'Member BIRONA' : roleLabel}
                </p>
                <p className="truncate text-[10px] text-white/85">
                  {workspaceLabel}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10">
            <UserRound size={20} />
          </div>
        )}
      </div>

      {/* Navigasi */}
      <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 [scrollbar-color:rgba(255,255,255,0.25)_transparent] [scrollbar-width:thin]">
        {!compact && <p className="mb-2 px-3 text-xs font-semibold tracking-wide">MENU UTAMA</p>}

        <ul className="space-y-1">
          {menu.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={
                    item.path === '/manager' ||
                    item.path === '/employee' ||
                    item.path === '/member/dashboard'
                  }
                  onClick={() => mobile && onClose?.()}
                  title={compact ? item.label : undefined}
                  className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {({ isActive }) => (
                    <motion.span
                      initial={false}
                      whileHover={{ x: isActive || compact ? 0 : 3 }}
                      whileTap={{ scale: 0.98 }}
                      className={`flex min-h-[46px] items-center rounded-xl border px-4 text-sm font-semibold transition-colors duration-200 ${
                        compact ? 'justify-center px-0' : 'gap-4'
                      } ${
                        isActive
                          ? 'border-white/15 bg-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_3px_8px_rgba(0,0,0,0.2)]'
                          : 'border-transparent hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon size={22} strokeWidth={1.8} className="shrink-0" />
                      {!compact && <span className="whitespace-nowrap">{item.label}</span>}
                    </motion.span>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Bawah */}
      <div className="shrink-0 px-4 pb-4 pt-2">
        <button
          type="button"
          onClick={handleLogout}
          title={compact ? 'Logout' : undefined}
          className={`flex min-h-[44px] w-full items-center rounded-xl px-4 text-sm font-semibold transition-colors hover:bg-white/[0.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
            compact ? 'justify-center px-0' : 'gap-4'
          }`}
        >
          <LogOut size={22} strokeWidth={1.8} className="shrink-0" />
          {!compact && 'Logout'}
        </button>

        {!compact && (
          <div className="mt-3 text-center">
            <p className="text-[9px] font-medium tracking-wide">
              {isMember ? 'BIRONA MEMBER SYSTEM' : 'BIRONA MANAGEMENT SYSTEM'}
            </p>
            <p className="mt-0.5 text-[8px] text-white/80">Version 1.0.0</p>
          </div>
        )}
      </div>
    </motion.aside>
  )
}