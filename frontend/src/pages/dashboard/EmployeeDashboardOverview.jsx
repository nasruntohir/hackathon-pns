import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, Camera, ClipboardCheck, Clock3, MapPin, Package, UserCheck } from 'lucide-react'
import { getSession, getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

function todayWIB() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

export default function EmployeeDashboardOverview() {
  const navigate = useNavigate()
  const user = getSession()?.user
  const [today, setToday] = useState(null)
  const [schedule, setSchedule] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboard() {
      const token = getToken()
      if (!API_URL || !token) {
        setLoading(false)
        return
      }

      try {
        const headers = { Accept: 'application/json', Authorization: `Bearer ${token}` }
        const [attendanceResponse, scheduleResponse] = await Promise.all([
          fetch(`${API_URL}/api/attendance/today`, { headers }),
          fetch(`${API_URL}/api/shifts?date=${todayWIB()}`, { headers }),
        ])

        const attendanceResult = await attendanceResponse.json().catch(() => ({}))
        const scheduleResult = await scheduleResponse.json().catch(() => ({}))

        setToday(attendanceResponse.ok ? attendanceResult.data : null)

        if (scheduleResponse.ok) {
          const rows = Array.isArray(scheduleResult.data) ? scheduleResult.data : []
          setSchedule(rows.find((row) => row.employee_id === user?.employee_id || row.employee_id === user?.id) || rows[0] || null)
        }
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [user?.employee_id, user?.id])

  const status = today?.status === 'leave'
    ? 'Izin'
    : today?.status === 'late'
      ? 'Terlambat'
      : today?.status === 'present'
        ? 'Hadir'
        : 'Belum Absen'

  const statusStyle = status === 'Hadir'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : status === 'Terlambat'
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : status === 'Izin'
        ? 'border-blue-200 bg-blue-50 text-blue-700'
        : 'border-slate-200 bg-slate-50 text-slate-600'

  const firstName = (user?.name || 'Karyawan').split(' ')[0]

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl space-y-6">
      <section className="overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#17105f_0%,#3426a3_55%,#536bd6_100%)] p-6 text-white shadow-[0_12px_30px_rgba(28,20,99,0.22)] sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">Dashboard Karyawan</p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Selamat datang, {firstName}</h1>
            <p className="mt-2 text-sm text-blue-100">
              Kelola absensi, shift, SOP, dan persediaan dari satu halaman.
            </p>
          </div>

          <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-md">
            <p className="text-[11px] font-semibold text-blue-100">Tanggal Hari Ini</p>
            <p className="mt-1 text-sm font-bold">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_4px_12px_rgba(28,20,99,0.12)] sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6d72ad]">Status Kehadiran</p>
              <h2 className="mt-1 text-xl font-bold text-[#1c1463]">Absensi Hari Ini</h2>
            </div>
            <span className={`rounded-full border px-4 py-1.5 text-xs font-bold ${statusStyle}`}>
              {loading ? 'Memuat' : status}
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff] p-4">
              <Clock3 size={20} className="text-[#4128c8]" />
              <p className="mt-3 text-[11px] text-slate-500">Jam Masuk</p>
              <p className="mt-1 text-lg font-bold text-[#1c1463]">{today?.check_in || '-'}</p>
            </div>
            <div className="rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff] p-4">
              <Clock3 size={20} className="text-[#4128c8]" />
              <p className="mt-3 text-[11px] text-slate-500">Jam Pulang</p>
              <p className="mt-1 text-lg font-bold text-[#1c1463]">{today?.check_out || '-'}</p>
            </div>
            <div className="rounded-2xl border border-[#d3e2fc] bg-[#e9f0ff] p-4">
              <MapPin size={20} className="text-[#4128c8]" />
              <p className="mt-3 text-[11px] text-slate-500">Lokasi</p>
              <p className="mt-1 text-sm font-bold text-[#1c1463]">
                {today?.location ? 'Terdeteksi' : 'Belum tersedia'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/employee/attendance')}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#40369d] text-sm font-bold text-white shadow-lg shadow-indigo-950/10 transition hover:bg-[#302779]"
          >
            <Camera size={17} />
            {today ? 'Lihat Absensi Hari Ini' : 'Buka Absensi'}
          </button>
        </section>

        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_4px_12px_rgba(28,20,99,0.12)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e9f0ff] text-[#4128c8]">
              <CalendarDays size={23} />
            </span>
            <div>
              <p className="text-xs text-slate-500">Shift Saya</p>
              <h2 className="text-lg font-bold text-[#1c1463]">{schedule?.shift_template_name || 'Belum ada shift'}</h2>
            </div>
          </div>
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Waktu Kerja</p>
            <p className="mt-1 text-lg font-bold text-[#1c1463]">
              {schedule?.start_time && schedule?.end_time
                ? `${schedule.start_time.replace(':', '.')} – ${schedule.end_time.replace(':', '.')}`
                : 'Belum dijadwalkan'}
            </p>
          </div>
        </section>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Absensi', text: 'Absen masuk atau pulang', icon: UserCheck, path: '/employee/attendance' },
          { label: 'SOP', text: 'Baca prosedur kerja', icon: ClipboardCheck, path: '/employee/sop' },
          { label: 'Persediaan', text: 'Lihat stok barang', icon: Package, path: '/employee/stock' },
        ].map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.path)}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-[0_4px_10px_rgba(28,20,99,0.08)] transition hover:-translate-y-0.5 hover:border-[#b9c3ed]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e9f0ff] text-[#4128c8]"><Icon size={20} /></span>
              <span>
                <span className="block text-sm font-bold text-[#1c1463]">{item.label}</span>
                <span className="mt-1 block text-xs text-slate-500">{item.text}</span>
              </span>
            </button>
          )
        })}
      </section>
    </motion.div>
  )
}
