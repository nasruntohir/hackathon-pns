import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, Search } from 'lucide-react'
import { getSession, logout } from '../pages/auth/birona-auth'
import { clearSession, getCachedMember } from '../pages/service/memberService'

export default function Topbar({ role = 'manager', onOpenMenu }) {
  const navigate = useNavigate()
  const isManager = role === 'manager'
  const isMember = role === 'member'
  const sessionUser = getSession()?.user
  const member = isMember ? getCachedMember() : null
  const user = isMember
    ? { name: member?.name, email: member?.email }
    : sessionUser

  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const roleLabel = isManager ? 'Manager' : isMember ? 'Member' : 'Karyawan'
  const roleBadge = isManager
    ? 'Administrator'
    : isMember
      ? member?.tier
        ? `${String(member.tier).replace(/\s*member$/i, '')} Member`
        : 'Member BIRONA'
      : 'Employee'
  const initials = (user?.name || roleLabel)
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  const dateLabel = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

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
    <header className="sticky top-0 z-20 flex h-[4.5rem] items-center justify-between gap-3 bg-white px-4 shadow-[0_3px_6px_rgba(28,20,99,0.12)] sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-[#1c1463] transition hover:bg-slate-50 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-bold leading-tight text-[#1c1463] sm:text-xl">
            Dashboard {roleLabel}
          </h1>
          <p className="truncate text-[11px] text-[#1c1463] sm:text-xs">
            Selamat datang di panel {roleLabel.toLowerCase()}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="hidden whitespace-nowrap rounded-full bg-[#1c1463] px-4 py-2 text-[11px] font-semibold text-white shadow-md md:inline-flex">
          {dateLabel}
        </span>

        <label className="hidden items-center gap-2 rounded-full bg-[#241a7c] px-3.5 py-2 text-white shadow-md focus-within:ring-2 focus-within:ring-[#8fb5f1] sm:flex">
          <Search size={14} className="shrink-0" />
          <input
            type="search"
            placeholder="Cari sesuatu..."
            aria-label="Cari sesuatu"
            className="w-24 bg-transparent text-[11px] font-medium text-white outline-none placeholder:text-white/90 lg:w-36"
          />
        </label>

        <button
          type="button"
          aria-label="Notifikasi"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-[#1c1463] transition hover:bg-slate-100"
        >
          <Bell size={20} />
          <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="relative" ref={boxRef}>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={open}
            className="flex items-center gap-2.5 rounded-xl p-1 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4128c8]"
          >
            <span className="grad-brand flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold text-white shadow-md">
              {initials}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[11px] font-bold text-[#1c1463]">{roleLabel}</span>
              <span className="block text-[10px] text-[#1c1463]">{roleBadge}</span>
            </span>
            <ChevronDown
              size={16}
              className={`hidden text-[#1c1463] transition-transform sm:block ${open ? 'rotate-180' : ''}`}
            />
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-indigo-900/15"
            >
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-sm font-bold text-[#1c1463]">{user?.name || roleLabel}</p>
                <p className="truncate text-xs text-slate-500">{user?.email || roleBadge}</p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}