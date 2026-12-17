import { createContext, useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  Archive,
  ArrowRight,
  BookOpen,
  CalendarDays,
  SquareCheckBig,
  ClipboardList,
  Clock,
  Lock,
  Shield,
  SquarePen,
  Users,
} from 'lucide-react'
import './App.css'

const fontCss = `
.font-display { font-family: 'Anton', 'Impact', 'Arial Narrow', sans-serif; font-weight: 400; letter-spacing: 0.02em; }
.font-body { font-family: 'Inter', system-ui, sans-serif; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`

/* ---------- Warna & gradient (diambil dari Figma) ---------- */

const GRAD = 'grad-brand'
const SOFT = 'bg-[#ebf2ff]'
const CARD = `${SOFT} rounded-3xl fx-card`

/* ---------- Motion helpers (fade in saat masuk layar, fade out saat keluar) ---------- */

const EASE = [0.22, 1, 0.36, 1]
const VIEWPORT = { once: false, amount: 0.2, margin: '0px 0px -6% 0px' }

function Reveal({ children, delay = 0, y = 32, amount, className = '', tag = 'div' }) {
  const reduce = useReducedMotion()
  const Tag = motion[tag]
  return (
    <Tag
      className={className}
      style={{ willChange: 'opacity, transform' }}
      initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : y }}
      whileInView={{
        opacity: 1,
        y: 0,
        transition: { duration: 1, ease: EASE, delay },
      }}
      viewport={{ ...VIEWPORT, ...(amount ? { amount } : {}) }}
      transition={{ duration: 0.6, ease: EASE }}
    >
      {children}
    </Tag>
  )
}

function Stagger({ children, className = '', tag = 'div', amount, gap = 0.1, delay = 0 }) {
  const Tag = motion[tag]
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ ...VIEWPORT, ...(amount ? { amount } : {}) }}
      variants={{
        hidden: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
        show: { transition: { staggerChildren: gap, delayChildren: delay } },
      }}
    >
      {children}
    </Tag>
  )
}

function Item({ children, className = '', tag = 'div', y = 28 }) {
  const reduce = useReducedMotion()
  const Tag = motion[tag]
  return (
    <Tag
      className={className}
      style={{ willChange: 'opacity, transform' }}
      variants={{
        hidden: {
          opacity: reduce ? 1 : 0,
          y: reduce ? 0 : y,
          transition: { duration: 0.5, ease: EASE },
        },
        show: { opacity: 1, y: 0, transition: { duration: 0.95, ease: EASE } },
      }}
    >
      {children}
    </Tag>
  )
}

/* ---------- Transisi halaman ---------- */

const NavContext = createContext(() => {})

function FadeLink({ to, children, ...props }) {
  const go = useContext(NavContext)
  return (
    <Link
      to={to}
      {...props}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        go(to)
      }}
    >
      {children}
    </Link>
  )
}

// Bungkus halaman lain (login, register, dll) dengan ini supaya juga fade in saat dibuka
export function PageTransition({ children }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={{ opacity: reduce ? 1 : 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

function Intro() {
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#1c1463] px-6 text-white"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: EASE } }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
      >
        <LogoMark className="h-16 w-16 text-white sm:h-20 sm:w-20" />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
        className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl"
      >
        BIRONA
      </motion.p>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.5 }}
        className="mt-2 text-sm text-blue-100/70"
      >
        Sistem manajemen operasional
      </motion.p>
      <div className="mt-8 h-0.5 w-40 overflow-hidden rounded-full bg-white/15">
        <motion.div
          className="h-full bg-sky-300"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.1 }}
        />
      </div>
    </motion.div>
  )
}

/* ---------- Data real dari backend ---------- */

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

function usePublicSummary() {
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    if (!API_URL) return undefined

    let cancelled = false

    async function load() {
      try {
        const response = await fetch(`${API_URL}/api/dashboard/public-summary`, {
          headers: { Accept: 'application/json' },
        })
        const result = await response.json().catch(() => ({}))
        if (!cancelled && response.ok && result.success !== false) {
          setSummary(result.data)
        }
      } catch {
        // Biarkan placeholder kosong jika backend tidak bisa dihubungi.
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  return summary
}

const pad2 = (value) => String(Math.max(Number(value) || 0, 0)).padStart(2, '0')

function clockTime(value) {
  const text = String(value || '')
  if (!text) return '-'
  return text.replace(/[.:]/, ' : ').slice(0, 7)
}

const heroChips = [
  { icon: CalendarDays, t: 'Absensi tercatat otomatis' },
  { icon: Archive, t: 'Stok barang selalu terpantau' },
  { icon: BookOpen, t: 'SOP mudah dicari tim' },
  { icon: SquarePen, t: 'Laporan siap dipantau' },
]

const days = ['Senin', 'Selasa', 'Rabu']

const stockTone = (pct) =>
  pct >= 60
    ? { bar: 'bg-[#bff5b2]', text: 'text-green-800' }
    : pct >= 30
      ? { bar: 'bg-[#fdf3b3]', text: 'text-amber-500' }
      : { bar: 'bg-[#ffc1ba]', text: 'text-red-600' }

const avatarTones = [
  'bg-[#d4167b] text-amber-300',
  'bg-[#f6c60f] text-[#1c1463]',
  'bg-[#0d7a0d] text-lime-200',
  'bg-[#8fb5f1] text-[#1c1463]',
]

const steps = [
  {
    title: 'Pilih peran anda',
    text: 'Admin, manager, atau karyawan. Tampilan menyesuaikan dengan peran yang dipilih.',
  },
  {
    title: 'Masuk dengan akun',
    text: 'Gunakan akun terdaftar. Belum punya akun? Daftar dalam beberapa menit.',
  },
  {
    title: 'Kelola dari satu tempat',
    text: 'Absensi, stok barang, SOP, dan data tim tersedia tanpa pindah aplikasi.',
  },
]

const roles = [
  { name: 'Admin', desc: 'Atur karyawan, inventaris, dan seluruh pengaturan sistem.' },
  { name: 'Manager', desc: 'Pantau kehadiran tim dan stok, lalu tinjau laporan.' },
  { name: 'Karyawan', desc: 'Absen, baca SOP, dan lihat jadwal kerja sendiri.' },
]

/* ---------- Small components ---------- */

function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 44 36" className={className} fill="currentColor" aria-hidden="true">
      <path d="M5 2h19c7 0 10.5 3.4 8.6 7.6C31.3 12.6 28 14 23 14H11z" />
      <path d="M10 17h17c7.5 0 11 3.6 8.8 8.4C33.8 29.700 29.500 32 23 32H2c7.500-1.200 12.500-3.700 14.500-7.200C12 24.800 9.200 22 10 17z" />
      <path d="M2 31c11-1.500 20-6 25-13" fill="none" stroke="#ebf2ff" strokeWidth="1.600" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

// Gelombang biru dekoratif. Bentuk dasar ada di pojok kanan atas; dibalik lewat class.
function Wave({ id, className = '' }) {
  return (
    <svg
      viewBox="0 0 520 340"
      aria-hidden="true"
      className={`pointer-events-none absolute -z-10 ${className}`}
      preserveAspectRatio="xMaxYMin meet"
    >
      <defs>
        <linearGradient id={`${id}-a`} x1="0.1" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#eaf1fb" />
          <stop offset="1" stopColor="#4b82c3" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" y1="0.9" x2="1" y2="0">
          <stop offset="0" stopColor="#9dbfe8" />
          <stop offset="1" stopColor="#2f68ad" />
        </linearGradient>
      </defs>
      <path
        d="M110 0C230 14 340 62 400 150c44 64 80 100 120 122V0z"
        fill={`url(#${id}-a)`}
        opacity="0.75"
      />
      <path
        d="M250 0c90 22 190 78 270 190V0z"
        fill={`url(#${id}-b)`}
        opacity="0.95"
      />
    </svg>
  )
}

function Avatar({ name, className = 'h-11 w-11 text-sm' }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#1c1463] font-bold text-white ${className}`}
    >
      {initials}
    </span>
  )
}

function CardTitle({ icon: Icon, children, light = false }) {
  return (
    <div className="flex items-center gap-3">
      <Icon size={30} strokeWidth={1.6} className={light ? 'text-white' : 'text-[#1c1463]'} />
      <h3 className={`text-lg font-bold sm:text-xl ${light ? 'text-white' : 'text-[#1c1463]'}`}>
        {children}
      </h3>
    </div>
  )
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4128c8]'

/* ---------- Page ---------- */

export default function App() {
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const preview = usePublicSummary()

  const previewStats = [
    {
      icon: Users,
      v: pad2(preview?.stats?.presentToday),
      lines: ['Hadir', `dari ${preview?.stats?.totalEmployees ?? 0}`],
    },
    { icon: Clock, v: pad2(preview?.stats?.lateToday), lines: ['Terlambat'] },
    { icon: Archive, v: pad2(preview?.stats?.lowStock), lines: ['Stok', 'menipis'] },
  ]

  const checkinLabels = { present: 'Tepat waktu', late: 'Terlambat', leave: 'Izin' }
  const checkinTones = { present: 'text-green-700', late: 'text-red-600', leave: 'text-amber-500' }

  const previewCheckins = (preview?.checkins || []).map((item) => ({
    n: item.name,
    r: item.role,
    time: clockTime(item.time),
    s: checkinLabels[item.status] || 'Tepat waktu',
    c: checkinTones[item.status] || 'text-green-700',
  }))

  const previewStock = preview?.stock || []
  const previewSops = preview?.sops || []
  const previewPeople = (preview?.employees?.initials || []).map((label, i) => ({
    i: label,
    tone: avatarTones[i % avatarTones.length],
  }))
  const remainingPeople = Math.max(
    (preview?.employees?.total || 0) - previewPeople.length,
    0
  )

  useEffect(() => {
    const t = setTimeout(() => setReady(true), reduce ? 0 : 1500)
    return () => clearTimeout(t)
  }, [reduce])

  useEffect(() => {
    document.body.style.overflow = ready ? '' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [ready])

  const go = (to) => {
    if (leaving) return
    setLeaving(true)
    setTimeout(() => navigate(to), reduce ? 0 : 450)
  }

  return (
    <NavContext.Provider value={go}>
      <main className="font-body min-h-screen overflow-x-clip bg-white text-[#1c1463]">
        <style>{fontCss}</style>
        <AnimatePresence>{!ready && <Intro />}</AnimatePresence>

        <motion.div
          animate={{ opacity: leaving ? 0 : 1 }}
          transition={{ duration: leaving ? 0.45 : 0.6, ease: EASE }}
        >
          {/* Hero (termasuk header) */}
          <div className="relative overflow-hidden">
            <Wave id="w1" className="right-0 top-0 w-[70%] max-w-[620px] sm:w-[48%]" />
            <Wave id="w2" className="bottom-0 left-0 w-[70%] max-w-[560px] rotate-180 sm:w-[42%]" />

            <motion.header
              initial={{ opacity: 0, y: reduce ? 0 : -14 }}
              animate={{ opacity: ready ? 1 : 0, y: ready || reduce ? 0 : -14 }}
              transition={{ duration: 0.9, ease: EASE }}
              className="relative z-40"
            >
              <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-10">
                <Link to="/" className="flex items-center gap-2" aria-label="BIRONA beranda">
                  <LogoMark className="h-9 w-10 text-[#1c1463]" />
                  <span className="text-lg font-bold tracking-tight text-[#1c1463] sm:text-xl">
                    BIRONA
                  </span>
                </Link>

                <div className="hidden items-center gap-10 text-base font-medium text-[#1c1463] md:flex">
                  <a href="#modul" className="transition-opacity duration-300 hover:opacity-70">Modul</a>
                  <a href="#cara-kerja" className="transition-opacity duration-300 hover:opacity-70">Cara kerja</a>
                  <a href="#peran" className="transition-opacity duration-300 hover:opacity-70">Peran</a>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-3">
                  <FadeLink
                    to="/select-role"
                    className={`rounded-xl px-3 py-2.5 text-sm font-medium text-[#1c1463] transition-opacity duration-300 hover:opacity-70 sm:text-base ${focusRing}`}
                  >
                    Login
                  </FadeLink>
                  <FadeLink
                    to="/member/register"
                    className={`rounded-xl bg-[#1c1463] px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-900/20 transition-colors duration-300 hover:bg-[#2c1f8a] sm:px-5 sm:text-base ${focusRing}`}
                  >
                    Register
                  </FadeLink>
                </div>
              </nav>
            </motion.header>

            <section className="relative mx-auto min-h-[560px] max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-10 lg:pb-40 lg:pt-16">
              {ready && (
                <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-14">
                  <Stagger amount={0.1} gap={0.12} delay={0.05} className="min-w-0">
                    <Item tag="h1" className="font-display text-[2.6rem] leading-[1.12] text-[#1c1463] sm:text-6xl lg:text-7xl">
                      Operasional kantor
                      <span className="mt-1 block text-[2.1rem] sm:text-5xl lg:text-[3.4rem]">
                        rapi dalam satu layar.
                      </span>
                    </Item>

                    <Item tag="p" className="mt-7 max-w-xl text-base leading-8 text-[#1c1463] sm:mt-9">
                      BIRONA menyatukan absensi, stok barang, SOP, dan data karyawan di satu
                      sistem, supaya tim anda tidak lagi berpindah antar spreadsheet dan grup chat.
                    </Item>

                    <Item tag="ul" className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-x-9 sm:gap-y-4">
                      {heroChips.map(({ icon: Icon, t }) => (
                        <li
                          key={t}
                          className={`flex items-center gap-4 rounded-lg px-4 py-3 text-sm font-medium text-white fx-chip ${GRAD}`}
                        >
                          <Icon size={22} strokeWidth={1.8} className="shrink-0" />
                          {t}
                        </li>
                      ))}
                    </Item>
                  </Stagger>

                  {/* Dashboard preview */}
                  <Reveal delay={0.2} amount={0.1} y={40} className="min-w-0">
                    <div className={`${SOFT} fx-float rounded-3xl p-4 sm:p-5`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xl font-bold text-[#1c1463]">Hari ini</p>
                          <p className="text-sm text-[#1c1463]">Ringkasan operasional kantor.</p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#b9f7a8] px-2 py-0.5 text-[11px] font-semibold text-black">
                          <span className="h-1.5 w-1.5 rounded-full bg-black" />
                          Aktif
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                        {previewStats.map(({ icon: Icon, v, lines }, index) => (
                          <div key={`${index}-${v}`} className={`rounded-2xl p-3 text-white fx-chip grad-stat sm:p-4`}>
                            <Icon size={18} strokeWidth={1.8} />
                            <div className="mt-2 flex flex-col gap-1 sm:mt-3 sm:flex-row sm:items-center sm:gap-2.5">
                              <span className="text-2xl font-extrabold leading-none sm:text-3xl">{v}</span>
                              <span aria-hidden="true" className="hidden h-8 w-px bg-white/80 sm:block" />
                              <span className="text-[10px] font-medium leading-4 sm:text-[11px]">
                                {lines.map((l, i) => (
                                  <span key={l} className="block">{l}{i === 0 && lines.length > 1 ? '' : ''}</span>
                                ))}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-6 flex items-center justify-between px-1 text-sm">
                        <span className="font-bold">Absen masuk</span>
                        <span>Terbaru</span>
                      </div>
                      <ul className="mt-3 space-y-4 px-1 pb-2">
                        {previewCheckins.length === 0 && (
                          <li className="text-xs text-[#1c1463]/70">
                            Belum ada absensi masuk hari ini.
                          </li>
                        )}
                        {previewCheckins.map((c, index) => (
                          <li key={`${c.n}-${index}`} className="flex items-center gap-3">
                            <Avatar name={c.n} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{c.n}</p>
                              <p className="truncate text-xs">{c.r}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-semibold">{c.time}</p>
                              <p className={`text-xs font-medium ${c.c}`}>{c.s}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:gap-4 lg:pl-14">
                      <FadeLink
                        to="/select-role"
                        className={`group inline-flex items-center justify-center gap-2 rounded-xl bg-[#1c1463] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-indigo-900/25 transition-colors duration-300 hover:bg-[#2c1f8a] sm:text-base ${focusRing}`}
                      >
                        Masuk ke sistem
                        <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </FadeLink>
                      <FadeLink
                        to="/member/register"
                        className={`inline-flex items-center justify-center rounded-xl bg-[#e9efff] px-6 py-4 text-sm font-semibold text-[#1c1463] shadow-md shadow-indigo-900/10 transition-colors duration-300 hover:bg-[#dbe6ff] sm:text-base ${focusRing}`}
                      >
                        Buat akun
                      </FadeLink>
                    </div>
                  </Reveal>
                </div>
              )}
            </section>
          </div>

          {/* Modul */}
          <section id="modul" className="scroll-mt-20 px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="mx-auto max-w-7xl">
              <Reveal className="max-w-2xl">
                <h2 className="font-display text-4xl text-[#1c1463] sm:text-5xl">
                  Empat modul yang saling terhubung
                </h2>
                <p className="mt-3 max-w-xl text-base leading-6 text-[#1c1463]">
                  Setiap modul memakai data yang sama, perubahan di satu tempat terlihat di tempat lain.
                </p>
              </Reveal>

              <Stagger amount={0.08} gap={0.12} className="mt-10 space-y-5 sm:mt-12 sm:space-y-6">
                {/* Baris 1 */}
                <div className="grid gap-5 sm:gap-6 lg:grid-cols-[3fr_2fr]">
                  <Item className={`${CARD} p-5 sm:p-7`}>
                    <CardTitle icon={Users}>Management Kehadiran</CardTitle>
                    <p className="mt-3 max-w-md text-sm leading-5">
                      Pantau absensi dan jadwal kerja karyawan lengkap dengan catatan keterlambatan
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {days.map((d, i) => (
                        <li
                          key={d}
                          className={`flex items-center justify-between rounded-lg border border-[#a9c4ee] px-4 py-2 text-base font-semibold ${
                            i === 0 ? 'bg-[#8fb5f1]' : 'bg-[#d3e2fc]'
                          }`}
                        >
                          {d}
                          <ArrowRight size={18} />
                        </li>
                      ))}
                    </ul>
                  </Item>

                  <Item className={`rounded-3xl p-5 text-white fx-panel sm:p-7 ${GRAD}`}>
                    <CardTitle icon={Users} light>Management Karyawan</CardTitle>
                    <p className="mt-3 max-w-xs text-sm leading-5 text-white/90">
                      Kelola informasi dan aktivitas tim dari satu profil yang rapi
                    </p>
                    <div className="mt-9 flex items-center pl-1">
                      {previewPeople.map((p, i) => (
                        <span
                          key={`${p.i}-${i}`}
                          className={`-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold first:ml-0 ${p.tone}`}
                        >
                          {p.i}
                        </span>
                      ))}
                      {remainingPeople > 0 && (
                        <span className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#5b52b4]/90 text-xs font-bold text-white ring-1 ring-white/30">
                          {remainingPeople}+
                        </span>
                      )}
                    </div>
                  </Item>
                </div>

                {/* Baris 2 */}
                <div className="grid gap-5 sm:gap-6 lg:grid-cols-2">
                  <Item className={`${CARD} p-5 sm:p-7`}>
                    <CardTitle icon={ClipboardList}>Management Inventaris</CardTitle>
                    <p className="mt-3 text-sm leading-5">
                      Kelola persediaan barang secara terstruktur dan dapatkan peringatan sebelum stok habis.
                    </p>
                    <ul className="mt-6 space-y-3">
                      {previewStock.length === 0 && (
                        <li className="text-sm text-[#1c1463]/70">Belum ada data stok.</li>
                      )}
                      {previewStock.map((s) => {
                        const tone = stockTone(s.pct)
                        return (
                          <li
                            key={s.name}
                            className={`flex items-center justify-between rounded-lg px-4 py-2 text-sm font-semibold fx-row ${tone.bar}`}
                          >
                            <span className="text-[#1c1463]">{s.name}</span>
                            <span className={tone.text}>{s.pct}%</span>
                          </li>
                        )
                      })}
                    </ul>
                  </Item>

                  <Item className={`${CARD} p-5 sm:p-7`}>
                    <CardTitle icon={SquarePen}>Standar Operasional</CardTitle>
                    <p className="mt-3 max-w-md text-sm leading-5">
                      Akses prosedur kerja dalam satu platform dan tandai langkah yang sudah selesai
                    </p>
                    <ul className="mt-8 space-y-3 sm:mt-9">
                      {previewSops.length === 0 && (
                        <li className="text-sm text-[#1c1463]/70">Belum ada SOP.</li>
                      )}
                      {previewSops.map((t) => (
                        <li
                          key={t}
                          className="flex items-center justify-between rounded-lg border border-[#a9c4ee] bg-[#d3e2fc] px-4 py-2.5 text-sm font-semibold"
                        >
                          {t}
                          <SquareCheckBig size={19} />
                        </li>
                      ))}
                    </ul>
                  </Item>
                </div>
              </Stagger>
            </div>
          </section>

          {/* Cara kerja + Peran */}
          <div className="relative overflow-hidden">
            <Wave id="w3" className="left-0 top-0 w-[70%] max-w-[600px] -scale-x-100 sm:w-[44%]" />
            <Wave id="w4" className="bottom-0 right-0 w-[60%] max-w-[480px] -scale-y-100 sm:w-[34%]" />

            <section id="cara-kerja" className="scroll-mt-20 px-4 pb-10 pt-16 sm:px-6 lg:px-10 lg:pt-20">
              <div className="mx-auto max-w-6xl">
                <Reveal className="text-center">
                  <h2 className="font-display text-4xl text-[#1c1463] sm:text-5xl">
                    Mulai dalam tiga langkah
                  </h2>
                  <p className="mx-auto mt-4 max-w-md text-base leading-6 text-[#1c1463]">
                    Tidak perlu instalasi rumit. Cukup buka BIRONA di browser dari laptop atau ponsel.
                  </p>
                </Reveal>

                <Stagger tag="ol" gap={0.16} amount={0.2} className="mt-12 grid gap-9 sm:mt-14 md:grid-cols-3 md:gap-8">
                  {steps.map((s, i) => (
                    <Item
                      tag="li"
                      key={s.title}
                      className="relative rounded-2xl bg-[#d2e3fd] px-7 pb-6 pt-9 fx-card"
                    >
                      <span className="absolute -left-2 -top-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#1c1463] text-xl font-bold text-white">
                        {i + 1}
                      </span>
                      <h3 className="text-lg font-bold text-[#1c1463]">{s.title}</h3>
                      <p className="mt-2 text-sm leading-5 text-[#1c1463]">{s.text}</p>
                    </Item>
                  ))}
                </Stagger>
              </div>
            </section>

            <section id="peran" className="scroll-mt-20 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pb-24">
              <Reveal
                amount={0.15}
                y={40}
                className={`mx-auto max-w-6xl overflow-hidden rounded-[28px] px-5 py-10 text-white fx-panel sm:rounded-[36px] sm:px-10 sm:py-14 lg:px-14 ${GRAD}`}
              >
                <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
                  <div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10">
                      <Lock size={20} />
                    </span>
                    <h2 className="font-display mt-8 text-3xl leading-tight sm:text-4xl lg:text-[2.6rem]">
                      Setiap orang hanya melihat yang perlu dilihat
                    </h2>
                    <p className="mt-4 max-w-md text-base leading-6 text-white/90">
                      Hak akses diatur per peran, sehingga data sensitif tetap aman dan tampilan
                      tidak membingungkan.
                    </p>

                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                      <FadeLink
                        to="/select-role"
                        className="group inline-flex items-center justify-center gap-3 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#1c1463] transition-colors duration-300 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Masuk ke sistem
                        <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </FadeLink>
                      <FadeLink
                        to="/member/register"
                        className="inline-flex items-center justify-center rounded-lg px-6 py-3 fx-glass text-sm font-semibold text-white transition-colors duration-300 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        Buat akun
                      </FadeLink>
                    </div>
                  </div>

                  <Stagger tag="ul" gap={0.14} amount={0.2} className="space-y-4">
                    {roles.map((r) => (
                      <Item
                        tag="li"
                        key={r.name}
                        className="flex items-center gap-4 rounded-xl px-5 py-4 fx-glass"
                      >
                        <Shield size={26} strokeWidth={2.2} className="shrink-0 text-amber-400" />
                        <div className="min-w-0">
                          <p className="text-base font-bold">{r.name}</p>
                          <p className="mt-0.5 text-xs leading-5 text-white/90">{r.desc}</p>
                        </div>
                      </Item>
                    ))}
                  </Stagger>
                </div>
              </Reveal>
            </section>
          </div>

          {/* Footer */}
          <Reveal tag="footer" y={16} amount={0.5} className="border-t border-slate-200 bg-white px-4 py-8 sm:px-6 lg:px-10">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
              <Link to="/" className="flex items-center gap-2">
                <LogoMark className="h-7 w-8 text-[#1c1463]" />
                <span className="text-base font-bold tracking-tight text-[#1c1463]">BIRONA</span>
              </Link>
              <p className="text-xs text-slate-500">
                Sistem manajemen operasional terintegrasi. Hak cipta 2026 BIRONA.
              </p>
            </div>
          </Reveal>
        </motion.div>
      </main>
    </NavContext.Provider>
  )
}