import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  Package,
  PackagePlus,
  FileText,
  ChartColumn,
  Calculator,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Boxes,
  Users,
  ShoppingCart,
  ClipboardList,
  Headset,
  Sparkles,
} from 'lucide-react'

const managerMenu = [
  { label: 'Dashboard', path: '/manager', icon: LayoutDashboard },
  { label: 'Atur Shift', path: '/manager/shift', icon: CalendarDays },
  { label: 'Kehadiran', path: '/manager/attendance', icon: Users },
  { label: 'SOP', path: '/manager/sop', icon: ClipboardCheck },
  { label: 'Input Stok', path: '/manager/input-stock', icon: PackagePlus },
  { label: 'Lihat Stok', path: '/manager/stock', icon: Package },
  { label: 'Manajemen Menu', path: '/manager/menu', icon: ShoppingCart },
  { label: 'Pesanan Online', path: '/manager/orders', icon: ClipboardList },
  { label: 'Laporan', path: '/manager/reports', icon: ChartColumn },
  { label: 'HPP', path: '/manager/hpp', icon: Calculator },
]

const employeeMenu = [
  { label: 'Dashboard', path: '/employee', icon: LayoutDashboard },
  { label: 'Absen', path: '/employee/attendance', icon: CalendarDays },
  { label: 'SOP', path: '/employee/sop', icon: ClipboardCheck },
  { label: 'Input Stok', path: '/employee/input-stock', icon: PackagePlus },
  { label: 'Lihat Stok', path: '/employee/stock', icon: Package },
]

export default function Sidebar({
  role = 'manager',
  collapsed = false,
  setCollapsed,
  mobile = false,
}) {
  const navigate = useNavigate()

  const isManager = role === 'manager'
  const menu = isManager ? managerMenu : employeeMenu

  const roleLabel = isManager ? 'Manager' : 'Karyawan'

  const handleLogout = () => {
    localStorage.removeItem('demo-role')
    navigate('/')
  }

  return (
    <motion.aside
      initial={false}
      animate={{
        width: mobile
          ? isManager
            ? 270
            : 280
          : collapsed
            ? 82
            : isManager
              ? 270
              : 260,
      }}
      transition={{
        width: {
          duration: 0.3,
          ease: [0.22, 1, 0.36, 1],
        },
      }}
      className={`
        ${mobile
          ? 'relative flex w-full'
          : 'fixed left-0 top-0 z-30 hidden lg:flex'
        }
        h-screen shrink-0 flex-col overflow-hidden
        border-r border-white/[0.06]
        bg-[#102b50] text-white
        shadow-[8px_0_30px_rgba(15,35,65,0.06)]
      `}
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#d6bd83]/[0.07] blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full bg-blue-400/[0.06] blur-3xl" />

      {/* Logo */}
      <div className="relative flex h-[76px] shrink-0 items-center border-b border-white/[0.08] px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#d9bd7b] to-[#a98846] text-[#102b50] shadow-lg">
            <Boxes size={21} strokeWidth={2.2} />
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#102b50] bg-emerald-400" />
          </div>

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="min-w-0"
              >
                <h1 className="text-[18px] font-bold tracking-[1.5px] text-white">
                  BIRONA
                </h1>
                <p className="whitespace-nowrap text-[9px] font-semibold tracking-[1.8px] text-[#d6bd83]">
                  MANAGEMENT SYSTEM
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!mobile && setCollapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="absolute right-2 top-1/2 z-20 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg border border-white/10 bg-[#19395f] text-[#d6bd83] transition hover:bg-[#24466f] hover:text-white active:scale-90 lg:flex"
          >
            {collapsed ? (
              <ChevronRight size={15} />
            ) : (
              <ChevronLeft size={15} />
            )}
          </button>
        )}
      </div>

      {/* Workspace */}
      <div className="relative shrink-0 px-4 pb-3 pt-6">
        {!collapsed ? (
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.045] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-bold uppercase tracking-[1.8px] text-slate-400">
                Workspace
              </p>
              <Sparkles size={13} className="text-[#d6bd83]" />
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6bd83]/20 bg-[#d6bd83]/10 text-[#e3c986]">
                {isManager ? <Users size={17} /> : <ClipboardCheck size={17} />}
              </div>

              <div>
                <p className="text-[13px] font-semibold text-white">
                  {roleLabel}
                </p>
                <p className="text-[10px] text-slate-400">
                  {isManager ? 'Management Workspace' : 'Employee Workspace'}
                </p>
              </div>

              <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400" />
            </div>
          </div>
        ) : (
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
            <Users size={18} className="text-[#d6bd83]" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
        {!collapsed && (
          <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[1.8px] text-slate-500">
            Menu Utama
          </p>
        )}

        <div className="space-y-1.5">
          {menu.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path === '/manager' ||
                  item.path === '/employee'
                }
                onClick={() => {
                  if (mobile && setCollapsed) {
                    setCollapsed(false)
                  }
                }}
                title={collapsed ? item.label : undefined}
                className="group block outline-none"
              >
                {({ isActive }) => (
                  <motion.div
                    initial={false}
                    whileHover={{ x: isActive ? 0 : 3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`
                      relative flex min-h-[45px] items-center overflow-hidden
                      rounded-xl px-3 transition-colors duration-200
                      ${collapsed ? 'justify-center' : 'gap-3'}
                      ${
                        isActive
                          ? 'bg-gradient-to-r from-[#d6bd83]/20 to-[#d6bd83]/[0.07] text-[#f0d99f]'
                          : 'text-slate-400 hover:bg-white/[0.055] hover:text-white'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.div
                        layoutId={`active-sidebar-${role}`}
                        className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#d6bd83]"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                      />
                    )}

                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.2 : 1.8}
                      className={`relative z-10 shrink-0 ${
                        isActive ? 'text-[#e7cb8b]' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />

                    {!collapsed && (
                      <span
                        className={`whitespace-nowrap text-[12px] ${
                          isActive ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {item.label}
                      </span>
                    )}

                    {!collapsed && isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#e7cb8b]" />
                    )}
                  </motion.div>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Bottom */}
      <div className="relative shrink-0 border-t border-white/[0.08] p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl border border-[#d6bd83]/10 bg-gradient-to-br from-[#d6bd83]/10 to-transparent p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#d6bd83]/15 text-[#e4ca8b]">
                <Headset size={16} />
              </div>

              <div>
                <p className="text-[11px] font-semibold text-white">
                  Pusat Bantuan
                </p>
                <p className="text-[9px] text-slate-400">
                  Butuh bantuan menggunakan sistem?
                </p>
              </div>
            </div>
          </div>
        )}

        <motion.button
          type="button"
          onClick={handleLogout}
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.98 }}
          title={collapsed ? 'Logout' : undefined}
          className={`flex min-h-[43px] w-full items-center rounded-xl px-3 text-slate-400 transition hover:bg-red-400/10 hover:text-red-300 ${
            collapsed ? 'justify-center' : 'gap-3'
          }`}
        >
          <LogOut size={19} className="shrink-0" />
          {!collapsed && (
            <span className="text-[12px] font-medium">Logout</span>
          )}
        </motion.button>

        {!collapsed && (
          <div className="mt-3 border-t border-white/[0.06] pt-3 text-center">
            <p className="text-[9px] font-medium tracking-wide text-slate-500">
              BIRONA MANAGEMENT SYSTEM
            </p>
            <p className="mt-1 text-[9px] text-slate-600">
              Version 1.0.0
            </p>
          </div>
        )}
      </div>
    </motion.aside>
  )
}
