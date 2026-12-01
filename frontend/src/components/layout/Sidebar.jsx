
import { NavLink, useNavigate } from 'react-router-dom'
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
} from 'lucide-react'

const managerMenu = [
  {
    label: 'Dashboard',
    path: '/manager',
    icon: LayoutDashboard,
  },
  {
    label: 'Atur Shift',
    path: '/manager/shift',
    icon: CalendarDays,
  },
  {
    label: 'Kehadiran',
    path: '/manager/attendance',
    icon: Users,
  },
  {
    label: 'SOP',
    path: '/manager/sop',
    icon: ClipboardCheck,
  },
  {
    label: 'Input Stok',
    path: '/manager/input-stock',
    icon: PackagePlus,
  },
  {
    label: 'Lihat Stok',
    path: '/manager/stock',
    icon: Package,
  },
  {
    label: 'Laporan',
    path: '/manager/reports',
    icon: ChartColumn,
  },
  {
    label: 'HPP',
    path: '/manager/hpp',
    icon: Calculator,
  },
]

const employeeMenu = [
  {
    label: 'Dashboard',
    path: '/employee',
    icon: LayoutDashboard,
  },
  {
    label: 'Absen',
    path: '/employee/attendance',
    icon: CalendarDays,
  },
  {
    label: 'SOP',
    path: '/employee/sop',
    icon: ClipboardCheck,
  },
  {
    label: 'Input Stok',
    path: '/employee/input-stock',
    icon: PackagePlus,
  },
  {
    label: 'Lihat Stok',
    path: '/employee/stock',
    icon: Package,
  },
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
  const roleDescription = isManager
    ? 'Management Panel'
    : 'Employee Panel'

  const handleLogout = () => {
    localStorage.removeItem('demo-role')
    navigate('/')
  }

  return (
    <aside
      className={`
        ${collapsed ? 'w-[82px]' : 'w-[260px]'}
        ${mobile ? 'flex' : 'hidden lg:flex'}
        h-screen
        shrink-0
        flex-col
        border-r border-slate-200
        bg-white
        transition-[width]
        duration-300
        ease-in-out
        overflow-hidden
      `}
    >
      {/* Logo */}
      <div
        className={`flex h-[76px] shrink-0 items-center ${
          collapsed ? 'justify-center px-3' : 'justify-between px-6'
        } border-b border-slate-100`}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200">
            <Boxes size={21} strokeWidth={2.2} />
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-slate-900">
                Operia
              </h1>
              <p className="text-[10px] font-medium tracking-[1.5px] text-slate-400">
                OPERATION MANAGEMENT
              </p>
            </div>
          )}
        </div>

        {!mobile && setCollapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="absolute left-auto ml-[220px] hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 lg:flex"
            style={{
              marginLeft: collapsed ? '42px' : '220px',
            }}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight size={15} />
            ) : (
              <ChevronLeft size={15} />
            )}
          </button>
        )}
      </div>

      {/* Role information */}
      <div className={`${collapsed ? 'px-3' : 'px-5'} pt-6 pb-3`}>
        {!collapsed ? (
          <div className="rounded-xl bg-slate-50 px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[1.3px] text-slate-400">
              Workspace
            </p>

            <div className="mt-1.5 flex items-center gap-2">
              <div
                className={`h-2 w-2 rounded-full ${
                  isManager ? 'bg-blue-500' : 'bg-emerald-500'
                }`}
              />

              <span className="text-sm font-semibold text-slate-700">
                {roleLabel}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              {roleDescription}
            </p>
          </div>
        ) : (
          <div
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50"
            title={roleLabel}
          >
            <Users
              size={18}
              className={isManager ? 'text-blue-600' : 'text-emerald-600'}
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2">
        {!collapsed && (
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[1.4px] text-slate-400">
            Menu Utama
          </p>
        )}

        <div className="space-y-1">
          {menu.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/manager' || item.path === '/employee'}
                onClick={() => {
                  if (mobile && setCollapsed) {
                    setCollapsed(false)
                  }
                }}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `
                  group flex items-center rounded-xl px-3 py-3
                  transition-all duration-200
                  ${
                    collapsed
                      ? 'justify-center'
                      : 'gap-3'
                  }
                  ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }
                  `
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      size={19}
                      strokeWidth={isActive ? 2.2 : 1.8}
                      className="shrink-0"
                    />

                    {!collapsed && (
                      <span
                        className={`text-[13px] ${
                          isActive ? 'font-semibold' : 'font-medium'
                        }`}
                      >
                        {item.label}
                      </span>
                    )}

                    {!collapsed && isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-600" />
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Bottom section */}
      <div className="shrink-0 border-t border-slate-100 p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl bg-blue-50/70 p-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <FileText size={16} />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Pusat Bantuan
                </p>
                <p className="text-[10px] text-slate-400">
                  Butuh bantuan menggunakan sistem?
                </p>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center rounded-xl px-3 py-3 text-slate-500 transition hover:bg-red-50 hover:text-red-600 ${
            collapsed ? 'justify-center' : 'gap-3'
          }`}
        >
          <LogOut size={19} className="shrink-0" />

          {!collapsed && (
            <span className="text-[13px] font-medium">
              Logout
            </span>
          )}
        </button>

        {!collapsed && (
          <div className="mt-3 px-2 text-center">
            <p className="text-[10px] text-slate-400">
              Operia Management System
            </p>
            <p className="mt-0.5 text-[10px] text-slate-300">
              Version 1.0.0
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}
