
import {
  Search,
  Bell,
  ChevronDown,
  Menu,
  CalendarDays,
} from 'lucide-react'

export default function Navbar({ title, role, onMenuClick }) {
  const roleName = role === 'manager' ? 'Manager' : 'Karyawan'

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-md md:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="hidden text-xs text-slate-400 sm:block">
            Selamat datang di panel {roleName}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 xl:flex">
          <CalendarDays size={15} />
          <span>
            {new Intl.DateTimeFormat('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }).format(new Date())}
          </span>
        </div>

        <button
          className="hidden h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 transition hover:bg-slate-100 md:flex"
        >
          <Search size={17} />
          <span className="text-xs">Cari sesuatu...</span>
          <span className="ml-3 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]">
            /
          </span>
        </button>

        <button
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
        >
          <Bell size={18} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
        </button>

        <div className="flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50 sm:gap-3 sm:p-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#163a6b] text-xs font-bold text-white">
            {role === 'manager' ? 'MG' : 'KY'}
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-slate-800">
              {roleName}
            </p>
            <p className="text-[10px] text-slate-400">
              {role === 'manager' ? 'Administrator' : 'Employee'}
            </p>
          </div>

          <ChevronDown size={15} className="hidden text-slate-400 sm:block" />
        </div>
      </div>
    </header>
  )
}
