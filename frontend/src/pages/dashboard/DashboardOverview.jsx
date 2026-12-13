import { motion, useReducedMotion } from 'motion/react'
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Clock,
  Coffee,
  Package,
  TriangleExclamationPoint,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { getSession } from '../auth/birona-auth'

/* ---------- Data ---------- */

const stats = [
  { title: 'Total Karyawan', value: '24', note: 'Karyawan terdaftar', icon: Users, featured: true },
  { title: 'Hadir Hari Ini', value: '18', note: '75% dari total karyawan', icon: UserCheck, trend: '+12%' },
  { title: 'Tidak Hadir', value: '3', note: 'Belum melakukan absensi', icon: UserX },
  { title: 'Stok Menipis', value: '5', note: 'Barang perlu diperiksa', icon: Package },
]

const shifts = [
  { label: 'Shift Pagi', time: '07.00 – 15.00', total: '8 Karyawan' },
  { label: 'Shift Siang', time: '12.00 – 20.00', total: '6 Karyawan' },
  { label: 'Shift Malam', time: '15.00 – 23.00', total: '4 Karyawan' },
]

const attendance = [
  { name: 'Andi Pratama', role: 'Barista', time: '07.52', status: 'Hadir' },
  { name: 'Nadia Putri', role: 'Kasir', time: '07.55', status: 'Hadir' },
  { name: 'Rizky Ramadhan', role: 'Kitchen', time: '08.02', status: 'Hadir' },
  { name: 'Dinda Maharani', role: 'Barista', time: '08.15', status: 'Terlambat' },
  { name: 'Bima Saputra', role: 'Kitchen', time: '-', status: 'Belum hadir' },
]

const statusTone = {
  Hadir: 'bg-[#c4f7b5] text-[#0b5a0b]',
  Terlambat: 'bg-[#fdf3b3] text-[#8a5a00]',
  'Belum hadir': 'bg-[#ffc1ba] text-[#a31b12]',
}

const stock = [
  { name: 'Susu UHT', current: 8, minimum: 10, unit: 'liter' },
  { name: 'Biji Kopi', current: 12, minimum: 5, unit: 'kg' },
  { name: 'Gula Aren', current: 3, minimum: 5, unit: 'kg' },
  { name: 'Cup 16 oz', current: 45, minimum: 50, unit: 'pcs' },
]

const activities = [
  { title: 'Absensi karyawan', description: 'Nadia Putri telah melakukan absensi masuk.', time: '07.55 WIB', dot: 'bg-[#4128c8]' },
  { title: 'Permintaan stok', description: 'Stok susu mulai mendekati batas minimum.', time: '08.10 WIB', dot: 'bg-amber-400' },
  { title: 'Pembaruan SOP', description: 'SOP kebersihan area kerja diperbarui.', time: '09.00 WIB', dot: 'bg-green-500' },
]

/* ---------- Gaya bersama (sama dengan halaman Atur Shift) ---------- */

const card =
  'rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_4px_10px_rgba(28,20,99,0.2)] sm:p-6'
const panel = 'rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff]'
const tableGrid = 'md:grid md:grid-cols-[1.5fr_1fr_1fr_1fr] md:items-center md:gap-3'

function IconBox({ icon: Icon, size = 24, className = 'h-12 w-12' }) {
  return (
    <span
      className={`grad-brand flex shrink-0 items-center justify-center rounded-xl text-white shadow-md ${className}`}
    >
      <Icon size={size} />
    </span>
  )
}

function CardHeader({ icon, title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-4">
        <IconBox icon={icon} />
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold leading-tight text-[#1c1463]">{title}</h2>
          <p className="truncate text-xs text-[#1c1463]">{subtitle}</p>
        </div>
      </div>
      {action}
    </div>
  )
}

function Rise({ children, delay = 0, className = '' }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function StatCard({ item }) {
  const Icon = item.icon
  const f = item.featured
  return (
    <div
      className={`rounded-[28px] p-5 transition-transform duration-300 hover:-translate-y-1 ${
        f
          ? 'grad-brand fx-panel text-white'
          : 'border border-slate-200 bg-white text-[#1c1463] shadow-[0_4px_10px_rgba(28,20,99,0.2)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={`text-sm font-semibold ${f ? 'text-white' : 'text-[#1c1463]'}`}>{item.title}</p>
        {f ? (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
            <Icon size={22} />
          </span>
        ) : (
          <IconBox icon={Icon} size={22} className="h-11 w-11" />
        )}
      </div>

      <p className="mt-4 text-4xl font-extrabold leading-none tracking-tight">{item.value}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {item.trend && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#c4f7b5] px-2 py-0.5 text-[11px] font-bold text-[#0b5a0b]">
            <ArrowUpRight size={12} />
            {item.trend}
          </span>
        )}
        <p className={`text-xs ${f ? 'text-white/85' : 'text-slate-500'}`}>{item.note}</p>
      </div>
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  if (h < 11) return 'pagi'
  if (h < 15) return 'siang'
  if (h < 18) return 'sore'
  return 'malam'
}

/* ---------- Halaman ---------- */

export default function DashboardOverview({ role = 'manager' }) {
  const isManager = role === 'manager'
  const user = getSession()?.user
  const firstName = (user?.name || (isManager ? 'Manager' : 'Karyawan')).split(' ')[0]

  return (
    <div className="mx-auto max-w-6xl space-y-6 lg:space-y-8">
      {/* Sapaan */}
      <Rise>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#1c1463] sm:text-3xl">
              Selamat {greeting()}, {firstName}
            </h2>
            <p className="mt-1 text-sm text-[#1c1463]">
              Berikut ringkasan aktivitas operasional hari ini.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#1c1463] px-4 py-2 text-[11px] font-semibold text-white shadow-md md:hidden">
            <CalendarDays size={14} />
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>
      </Rise>

      {/* Statistik */}
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {stats.map((item, i) => (
          <Rise key={item.title} delay={i * 0.06}>
            <StatCard item={item} />
          </Rise>
        ))}
      </div>

      {/* Shift + status */}
      <div className="grid gap-5 lg:gap-6 xl:grid-cols-3">
        <Rise className="xl:col-span-2">
          <section className={`${card} h-full`}>
            <CardHeader icon={Clock} title="Shift Hari Ini" subtitle="Ringkasan jadwal kerja" />
            <div className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-4">
              {shifts.map((s) => (
                <div key={s.label} className={`${panel} p-4`}>
                  <p className="text-xs font-bold text-[#1f5fc2]">{s.label}</p>
                  <p className="mt-3 text-lg font-extrabold text-[#1c1463]">{s.time}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#1c1463]">
                    <Users size={13} />
                    {s.total}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </Rise>

        <Rise delay={0.08}>
          <section className={`${card} h-full`}>
            <CardHeader icon={Activity} title="Status Operasional" subtitle="Kondisi saat ini" />

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#bff5b2] bg-[#e6fbe0] p-4">
              <span className="h-3 w-3 shrink-0 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.7)]" />
              <div>
                <p className="text-sm font-bold text-[#0b5a0b]">Operasional</p>
                <p className="mt-0.5 text-xs text-[#0b5a0b]">Sistem berjalan normal</p>
              </div>
            </div>

            <dl className="mt-4 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 py-3">
                <dt className="text-slate-500">Karyawan hadir</dt>
                <dd className="font-bold text-[#1c1463]">18 / 24</dd>
              </div>
              <div className="flex items-center justify-between pt-3">
                <dt className="text-slate-500">Aktivitas</dt>
                <dd className="font-bold text-green-700">Normal</dd>
              </div>
            </dl>
          </section>
        </Rise>
      </div>

      {/* Kehadiran + stok */}
      <div className="grid gap-5 lg:gap-6 xl:grid-cols-3">
        <Rise className="xl:col-span-2">
          <section className={`${card} h-full`}>
            <CardHeader
              icon={UserCheck}
              title="Kehadiran Karyawan"
              subtitle="Aktivitas absensi hari ini"
              action={
                <button
                  type="button"
                  className="shrink-0 rounded-md text-xs font-bold text-[#0a63c9] transition hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4128c8]"
                >
                  Lihat semua
                </button>
              }
            />

            <div className="mt-5" role="table" aria-label="Kehadiran karyawan hari ini">
              <div
                role="row"
                className={`hidden rounded-sm border border-slate-500/60 bg-[#e9f0ff] px-4 py-3 text-sm font-bold text-[#1c1463] shadow-[0_2px_3px_rgba(0,0,0,0.2)] ${tableGrid}`}
              >
                <span role="columnheader">Nama</span>
                <span role="columnheader">Posisi</span>
                <span role="columnheader">Jam Masuk</span>
                <span role="columnheader">Status</span>
              </div>

              <div className="space-y-2.5 md:mt-2.5">
                {attendance.map((p) => (
                  <div
                    key={p.name}
                    role="row"
                    className={`rounded-xl border border-slate-300 bg-white p-4 shadow-[0_2px_3px_rgba(0,0,0,0.15)] md:rounded-sm md:border-slate-500/60 md:px-4 md:py-3 md:shadow-[0_2px_3px_rgba(0,0,0,0.25)] ${tableGrid}`}
                  >
                    <div className="flex items-center justify-between gap-3 md:contents">
                      <div className="md:contents">
                        <p role="cell" className="text-sm font-semibold text-[#1c1463] md:font-medium">
                          {p.name}
                        </p>
                        <p role="cell" className="mt-0.5 text-xs text-slate-500 md:mt-0 md:text-sm md:text-[#1c1463]">
                          {p.role}
                          <span className="md:hidden"> &middot; {p.time}</span>
                        </p>
                        <p role="cell" className="hidden text-sm text-[#1c1463] md:block">
                          {p.time}
                        </p>
                      </div>
                      <span
                        role="cell"
                        className={`inline-block shrink-0 justify-self-start rounded-full px-3 py-1 text-xs font-semibold ${statusTone[p.status]}`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </Rise>

        <Rise delay={0.08}>
          <section className={`${card} h-full`}>
            <CardHeader icon={TriangleExclamationPoint} title="Stok Menipis" subtitle="Perlu perhatian" />

            <ul className="mt-5 space-y-4">
              {stock.map((s) => {
                const low = s.current <= s.minimum
                const pct = Math.min((s.current / Math.max(s.minimum * 2, 1)) * 100, 100)
                return (
                  <li key={s.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#1c1463]">{s.name}</span>
                      <span className={`text-xs font-bold ${low ? 'text-amber-600' : 'text-[#1f5fc2]'}`}>
                        {s.current} {s.unit}
                      </span>
                    </div>
                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9f0ff]"
                      role="progressbar"
                      aria-label={`Stok ${s.name}`}
                      aria-valuemin={0}
                      aria-valuemax={s.minimum * 2}
                      aria-valuenow={s.current}
                    >
                      <div
                        className={`h-full rounded-full ${
                          low ? 'bg-amber-400' : 'bg-gradient-to-r from-[#1c1463] to-[#4128c8]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Minimum {s.minimum} {s.unit}
                    </p>
                  </li>
                )
              })}
            </ul>
          </section>
        </Rise>
      </div>

      {/* Aktivitas */}
      <Rise>
        <section className={card}>
          <CardHeader icon={Activity} title="Aktivitas Terbaru" subtitle="Ringkasan aktivitas sistem" />

          <ol className="mt-5 space-y-3">
            {activities.map((a) => (
              <li key={a.title} className={`${panel} flex gap-4 p-4`}>
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${a.dot}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-bold text-[#1c1463]">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.time}</p>
                  </div>
                  <p className="mt-1 text-sm text-[#1c1463]">{a.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </Rise>

      {!isManager && (
        <Rise>
          <div className="grad-brand fx-panel flex items-center gap-4 rounded-[28px] p-5 text-white sm:p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
              <Coffee size={22} />
            </span>
            <div>
              <p className="text-sm font-bold">Semangat menjalani shift hari ini!</p>
              <p className="mt-1 text-xs text-white/90">
                Jangan lupa periksa jadwal dan SOP sebelum memulai pekerjaan.
              </p>
            </div>
          </div>
        </Rise>
      )}
    </div>
  )
}