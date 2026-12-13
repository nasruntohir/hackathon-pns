import { createContext, useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  ArrowRight,
  Boxes,
  CalendarCheck,
  Check,
  ClipboardList,
  Clock,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react'

const fontCss = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
.font-display { font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif; }
.font-body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`

/* ---------- Motion helpers (fade in saat masuk layar, fade out saat keluar) ---------- */

const EASE = [0.22, 1, 0.36, 1]
const VIEWPORT = { once: false, amount: 0.2, margin: '0px 0px -6% 0px' }

// Satu elemen: fade + naik halus saat masuk, fade + turun halus saat keluar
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

// Grup: anak-anaknya muncul berurutan, dan menghilang berurutan terbalik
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

/* ---------- Transisi halaman: intro saat dibuka, fade out saat pindah halaman ---------- */

const NavContext = createContext(() => {})

// Link yang fade out dulu sebelum pindah halaman (tetap bisa ctrl/cmd + klik untuk tab baru)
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
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0e2444] px-6 text-white"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: EASE } }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="rounded-[22px] ring-1 ring-white/25"
      >
        <LogoMark className="h-16 w-16 sm:h-20 sm:w-20" />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
        className="font-display mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl"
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
          className="h-full bg-amber-400"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.3, ease: 'easeInOut', delay: 0.1 }}
        />
      </div>
    </motion.div>
  )
}

/* ---------- Data ---------- */

const week = [
  { d: 'Sen', v: 92 },
  { d: 'Sel', v: 88 },
  { d: 'Rab', v: 95 },
  { d: 'Kam', v: 84 },
  { d: 'Jum', v: 90 },
]

const stock = [
  { name: 'Kertas A4', pct: 78, low: false },
  { name: 'Tinta printer', pct: 22, low: true },
  { name: 'Map arsip', pct: 55, low: false },
]

const sopItems = [
  { t: 'Pembukaan kantor', done: true },
  { t: 'Serah terima shift', done: true },
  { t: 'Penutupan kas harian', done: false },
]

const checkins = [
  { n: 'Rina Wulandari', r: 'Staf Gudang', time: '07:52', ok: true },
  { n: 'Bagas Pratama', r: 'Admin', time: '08:03', ok: true },
  { n: 'Siti Nurhaliza', r: 'Supervisor', time: '08:21', ok: false },
]

const steps = [
  {
    title: 'Pilih peran Anda',
    text: 'Admin, manajer, atau karyawan. Tampilan menyesuaikan dengan peran yang dipilih.',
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
  { name: 'Manajer', desc: 'Pantau kehadiran tim dan stok, lalu tinjau laporan.' },
  { name: 'Karyawan', desc: 'Absen, baca SOP, dan lihat jadwal kerja sendiri.' },
]

const avatarTones = [
  'bg-sky-200 text-sky-900',
  'bg-amber-200 text-amber-900',
  'bg-emerald-200 text-emerald-900',
  'bg-rose-200 text-rose-900',
  'bg-violet-200 text-violet-900',
]

/* ---------- Small components ---------- */

function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#12305a" />
      <rect x="11" y="9" width="13" height="8" rx="4" fill="#ffffff" />
      <rect x="11" y="19" width="18" height="8" rx="4" fill="#ffffff" />
      <circle cx="29" cy="13" r="3" fill="#f5b83d" />
      <rect x="11" y="29" width="8" height="3" rx="1.5" fill="#7fb0f0" />
    </svg>
  )
}

function Avatar({ name, tone = 'bg-blue-100 text-blue-800' }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${tone}`}
    >
      {initials}
    </span>
  )
}

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'

/* ---------- Page ---------- */

export default function App() {
  const reduce = useReducedMotion()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  // Intro tampil setiap halaman dibuka, lalu konten masuk setelah intro selesai
  useEffect(() => {
    const t = setTimeout(() => setReady(true), reduce ? 0 : 1500)
    return () => clearTimeout(t)
  }, [reduce])

  // Kunci scroll selama intro
  useEffect(() => {
    document.body.style.overflow = ready ? '' : 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [ready])

  // Fade out halaman, baru pindah rute
  const go = (to) => {
    if (leaving) return
    setLeaving(true)
    setTimeout(() => navigate(to), reduce ? 0 : 450)
  }

  return (
    <NavContext.Provider value={go}>
    <main className="font-body min-h-screen overflow-x-clip bg-[#f6f8fc] text-slate-900">
      <style>{fontCss}</style>
      <AnimatePresence>{!ready && <Intro />}</AnimatePresence>

      <motion.div
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: leaving ? 0.45 : 0.6, ease: EASE }}
      >

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: reduce ? 0 : -14 }}
        animate={{ opacity: ready ? 1 : 0, y: ready || reduce ? 0 : -14 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="sticky top-0 z-40 border-b border-slate-200/70 bg-[#f6f8fc]/85 backdrop-blur-md"
      >
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5 sm:gap-3" aria-label="BIRONA beranda">
            <LogoMark className="h-9 w-9 sm:h-10 sm:w-10" />
            <span className="font-display text-lg font-extrabold tracking-tight text-[#12305a] sm:text-xl">
              BIRONA
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#modul" className="transition-colors duration-300 hover:text-[#12305a]">Modul</a>
            <a href="#cara-kerja" className="transition-colors duration-300 hover:text-[#12305a]">Cara kerja</a>
            <a href="#peran" className="transition-colors duration-300 hover:text-[#12305a]">Peran</a>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <FadeLink
              to="/select-role"
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition-colors duration-300 hover:bg-slate-200/60 sm:px-3.5 ${focusRing}`}
            >
              Login
            </FadeLink>
            <FadeLink
              to="/member/register"
              className={`rounded-xl bg-[#12305a] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors duration-300 hover:bg-[#1b447c] sm:px-5 ${focusRing}`}
            >
              Register
            </FadeLink>
          </div>
        </nav>
      </motion.header>

      {/* Hero */}
      <section className="relative mx-auto min-h-[560px] max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-10 lg:pb-32 lg:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_60%_at_80%_0%,rgba(127,176,240,0.28),transparent)] sm:h-[520px]"
        />

        {ready && (
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <Stagger amount={0.1} gap={0.12} delay={0.05} className="min-w-0">
            <Item>
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600">
                <ShieldCheck size={15} className="shrink-0 text-emerald-600" />
                <span className="truncate">Akses berbasis peran, data terpusat</span>
              </div>
            </Item>

            <Item tag="h1" className="font-display mt-6 text-[2.25rem] font-extrabold leading-[1.08] tracking-tight text-[#0e2444] sm:text-5xl lg:text-6xl xl:text-[4.25rem] xl:leading-[1.05]">
              Operasional kantor, rapi dalam satu layar.
            </Item>

            <Item tag="p" className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:mt-6 sm:text-lg sm:leading-8">
              BIRONA menyatukan absensi, stok barang, SOP, dan data karyawan di satu
              sistem, supaya tim Anda tidak lagi berpindah antar spreadsheet dan grup chat.
            </Item>

            <Item className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row">
              <FadeLink
                to="/select-role"
                className={`group inline-flex items-center justify-center gap-3 rounded-xl bg-[#12305a] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-900/20 transition-colors duration-300 hover:bg-[#1b447c] ${focusRing}`}
              >
                Masuk ke sistem
                <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
              </FadeLink>
              <FadeLink
                to="/member/register"
                className={`inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-4 text-sm font-semibold text-slate-800 transition-colors duration-300 hover:border-[#12305a] ${focusRing}`}
              >
                Buat akun
              </FadeLink>
            </Item>

            <Item tag="ul" className="mt-9 grid max-w-xl gap-3 text-sm text-slate-600 sm:mt-10 sm:grid-cols-2">
              {[
                'Absensi tercatat otomatis',
                'Stok barang selalu terpantau',
                'SOP mudah dicari tim',
                'Laporan siap ditinjau',
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </Item>
          </Stagger>

          {/* Dashboard preview */}
          <Reveal delay={0.2} amount={0.1} y={40} className="relative min-w-0">
            <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-2xl shadow-blue-950/10 sm:rounded-[28px] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-[#0e2444]">Hari ini</p>
                  <p className="truncate text-xs text-slate-500">Ringkasan operasional kantor</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Aktif
                </span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { l: 'Hadir', v: '42', s: 'dari 48', i: Users },
                  { l: 'Terlambat', v: '3', s: 'orang', i: Clock },
                  { l: 'Stok menipis', v: '2', s: 'barang', i: Boxes },
                ].map((s) => {
                  const Icon = s.i
                  return (
                    <div key={s.l} className="rounded-2xl bg-[#f3f6fb] p-3 sm:p-4">
                      <Icon size={18} className="text-[#12305a]" />
                      <p className="font-display mt-3 text-2xl font-extrabold text-[#0e2444] sm:text-3xl">
                        {s.v}
                      </p>
                      <p className="text-[11px] leading-4 text-slate-500">
                        {s.l}
                        <br />
                        {s.s}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Absen masuk</span>
                  <span className="text-slate-500">Terbaru</span>
                </div>
                <ul className="mt-3 divide-y divide-slate-100">
                  {checkins.map((c) => (
                    <li key={c.n} className="flex items-center gap-3 py-3">
                      <Avatar name={c.n} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">{c.n}</p>
                        <p className="truncate text-xs text-slate-500">{c.r}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-slate-800">{c.time}</p>
                        <p className={`text-[11px] font-semibold ${c.ok ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {c.ok ? 'Tepat waktu' : 'Terlambat'}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-lg shadow-amber-900/5 lg:absolute lg:-bottom-10 lg:-left-10 lg:mt-0 lg:w-72">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-[#4a3200]">
                <Boxes size={20} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-amber-950">Tinta printer tersisa 22%</p>
                <p className="text-xs text-amber-800/80">Segera lakukan pemesanan ulang.</p>
              </div>
            </div>
          </Reveal>
        </div>
        )}
      </section>

      {/* Modul */}
      <section id="modul" className="scroll-mt-20 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0e2444] sm:text-4xl">
              Empat modul yang saling terhubung
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Setiap modul memakai data yang sama, jadi perubahan di satu tempat langsung
              terlihat di tempat lain.
            </p>
          </Reveal>

          <Stagger amount={0.08} gap={0.12} className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
            {/* Kehadiran */}
            <Item className="rounded-3xl border border-slate-200 bg-white p-6 sm:col-span-2 sm:p-8 lg:col-span-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#12305a]">
                <CalendarCheck size={23} />
              </span>
              <h3 className="font-display mt-5 text-xl font-bold text-[#0e2444]">
                Manajemen kehadiran
              </h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                Pantau absensi dan jadwal kerja karyawan, lengkap dengan catatan
                keterlambatan per hari.
              </p>
              <div
                className="mt-8 flex h-32 items-end gap-3 sm:gap-5"
                role="img"
                aria-label="Grafik kehadiran lima hari kerja"
              >
                {week.map((w, i) => (
                  <div key={w.d} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-24 w-full items-end rounded-xl bg-slate-100">
                      <motion.div
                        initial={{ height: reduce ? `${w.v}%` : '0%' }}
                        whileInView={{ height: `${w.v}%` }}
                        viewport={{ once: false, amount: 0.6 }}
                        transition={{ duration: 1.1, ease: EASE, delay: reduce ? 0 : 0.15 + i * 0.08 }}
                        className="w-full rounded-xl bg-[#12305a]"
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">{w.d}</span>
                  </div>
                ))}
              </div>
            </Item>

            {/* Karyawan */}
            <Item className="rounded-3xl bg-[#12305a] p-6 text-white sm:col-span-2 sm:p-8 lg:col-span-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
                <Users size={23} />
              </span>
              <h3 className="font-display mt-5 text-xl font-bold">Manajemen karyawan</h3>
              <p className="mt-2 text-sm leading-6 text-blue-100/90">
                Kelola informasi dan aktivitas tim dari satu profil yang rapi.
              </p>
              <div className="mt-8 flex -space-x-2">
                {['Rina W', 'Bagas P', 'Siti N', 'Dimas A', 'Maya K'].map((n, i) => (
                  <Avatar key={n} name={n} tone={`${avatarTones[i]} ring-2 ring-[#12305a]`} />
                ))}
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-bold ring-2 ring-[#12305a]">
                  +43
                </span>
              </div>
            </Item>

            {/* Inventaris */}
            <Item className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#12305a]">
                <Boxes size={23} />
              </span>
              <h3 className="font-display mt-5 text-xl font-bold text-[#0e2444]">
                Manajemen inventaris
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Kelola persediaan barang secara terstruktur dan dapatkan peringatan sebelum stok habis.
              </p>
              <ul className="mt-7 space-y-4">
                {stock.map((s, i) => (
                  <li key={s.name}>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{s.name}</span>
                      <span className={s.low ? 'text-amber-600' : 'text-slate-500'}>{s.pct}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ width: reduce ? `${s.pct}%` : '0%' }}
                        whileInView={{ width: `${s.pct}%` }}
                        viewport={{ once: false, amount: 0.6 }}
                        transition={{ duration: 1.1, ease: EASE, delay: reduce ? 0 : 0.2 + i * 0.1 }}
                        className={`h-2 rounded-full ${s.low ? 'bg-amber-400' : 'bg-[#12305a]'}`}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Item>

            {/* SOP */}
            <Item className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#12305a]">
                <ClipboardList size={23} />
              </span>
              <h3 className="font-display mt-5 text-xl font-bold text-[#0e2444]">
                Standar operasional
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Akses prosedur kerja dalam satu platform dan tandai langkah yang sudah selesai.
              </p>
              <ul className="mt-7 space-y-3">
                {sopItems.map((s) => (
                  <li
                    key={s.t}
                    className="flex items-center gap-3 rounded-xl bg-[#f3f6fb] px-4 py-3 text-sm font-medium text-slate-700"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                        s.done ? 'bg-emerald-500 text-white' : 'border-2 border-slate-300 bg-white'
                      }`}
                    >
                      {s.done && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span className={s.done ? 'text-slate-500 line-through' : ''}>{s.t}</span>
                  </li>
                ))}
              </ul>
            </Item>
          </Stagger>
        </div>
      </section>

      {/* Cara kerja */}
      <section
        id="cara-kerja"
        className="scroll-mt-20 border-y border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-10 lg:py-24"
      >
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <Reveal>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0e2444] sm:text-4xl">
              Mulai dalam tiga langkah
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-slate-600">
              Tidak perlu instalasi rumit. Cukup buka BIRONA di browser dari laptop atau ponsel.
            </p>
          </Reveal>

          <Stagger tag="ol" gap={0.18} amount={0.25} className="relative space-y-8">
            <span aria-hidden="true" className="absolute bottom-4 left-[19px] top-4 w-px bg-slate-200" />
            {steps.map((s, i) => (
              <Item tag="li" key={s.title} className="relative flex gap-5">
                <span className="font-display relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#12305a] text-sm font-bold text-white ring-8 ring-white">
                  {i + 1}
                </span>
                <div className="min-w-0 pt-1.5">
                  <h3 className="font-display text-lg font-bold text-[#0e2444]">{s.title}</h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-6 text-slate-600">{s.text}</p>
                </div>
              </Item>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Peran */}
      <section id="peran" className="scroll-mt-20 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <Reveal amount={0.15} y={40} className="mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#0e2444] px-5 py-10 text-white sm:rounded-[32px] sm:px-12 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
            <div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                <Lock size={22} />
              </span>
              <h2 className="font-display mt-6 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Setiap orang hanya melihat yang perlu dilihat
              </h2>
              <p className="mt-4 max-w-md text-base leading-7 text-blue-100/80">
                Hak akses diatur per peran, sehingga data sensitif tetap aman dan tampilan
                tidak membingungkan.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row">
                <FadeLink
                  to="/select-role"
                  className="group inline-flex items-center justify-center gap-3 rounded-xl bg-white px-6 py-4 text-sm font-semibold text-[#0e2444] transition-colors duration-300 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Masuk ke sistem
                  <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
                </FadeLink>
                <FadeLink
                  to="/member/register"
                  className="inline-flex items-center justify-center rounded-xl border border-white/25 px-6 py-4 text-sm font-semibold text-white transition-colors duration-300 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Buat akun
                </FadeLink>
              </div>
            </div>

            <Stagger tag="ul" gap={0.14} amount={0.2} className="space-y-3">
              {roles.map((r) => (
                <Item
                  tag="li"
                  key={r.name}
                  className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-[#3d2900]">
                    <ShieldCheck size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold">{r.name}</p>
                    <p className="mt-1 text-sm leading-6 text-blue-100/80">{r.desc}</p>
                  </div>
                </Item>
              ))}
            </Stagger>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <Reveal tag="footer" y={16} amount={0.5} className="border-t border-slate-200 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8" />
            <span className="font-display text-base font-extrabold tracking-tight text-[#12305a]">
              BIRONA
            </span>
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