
import {
  Users,
  UserCheck,
  UserX,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CalendarDays,
  Activity,
  AlertTriangle,
  Coffee,
} from 'lucide-react'

const stats = [
  {
    title: 'Total Karyawan',
    value: '24',
    note: 'Karyawan terdaftar',
    icon: Users,
    color: 'blue',
  },
  {
    title: 'Hadir Hari Ini',
    value: '18',
    note: '75% dari total karyawan',
    icon: UserCheck,
    color: 'green',
    trend: '+12%',
  },
  {
    title: 'Tidak Hadir',
    value: '3',
    note: 'Belum melakukan absensi',
    icon: UserX,
    color: 'red',
  },
  {
    title: 'Stok Menipis',
    value: '5',
    note: 'Barang perlu diperiksa',
    icon: Package,
    color: 'orange',
  },
]

const attendance = [
  { name: 'Andi Pratama', role: 'Barista', time: '07.52', status: 'Hadir' },
  { name: 'Nadia Putri', role: 'Kasir', time: '07.55', status: 'Hadir' },
  { name: 'Rizky Ramadhan', role: 'Kitchen', time: '08.02', status: 'Hadir' },
  { name: 'Dinda Maharani', role: 'Barista', time: '08.15', status: 'Terlambat' },
  { name: 'Bima Saputra', role: 'Kitchen', time: '-', status: 'Belum hadir' },
]

const activities = [
  {
    title: 'Absensi karyawan',
    description: 'Nadia Putri telah melakukan absensi masuk.',
    time: '07.55 WIB',
    color: 'bg-blue-500',
  },
  {
    title: 'Permintaan stok',
    description: 'Stok susu mulai mendekati batas minimum.',
    time: '08.10 WIB',
    color: 'bg-orange-500',
  },
  {
    title: 'Pembaruan SOP',
    description: 'SOP kebersihan area kerja diperbarui.',
    time: '09.00 WIB',
    color: 'bg-emerald-500',
  },
]

const stock = [
  { name: 'Susu UHT', current: 8, minimum: 10, unit: 'liter' },
  { name: 'Biji Kopi', current: 12, minimum: 5, unit: 'kg' },
  { name: 'Gula Aren', current: 3, minimum: 5, unit: 'kg' },
  { name: 'Cup 16 oz', current: 45, minimum: 50, unit: 'pcs' },
]

const colorMap = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-emerald-50 text-emerald-600',
  red: 'bg-red-50 text-red-600',
  orange: 'bg-orange-50 text-orange-600',
}

function StatCard({ item }) {
  const Icon = item.icon

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{item.title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {item.value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${colorMap[item.color]}`}>
          <Icon size={21} />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {item.trend && (
          <span className="flex items-center text-xs font-semibold text-emerald-600">
            <ArrowUpRight size={14} />
            {item.trend}
          </span>
        )}

        <p className="text-xs text-slate-400">{item.note}</p>
      </div>
    </div>
  )
}

export default function DashboardOverview({ role = 'manager' }) {
  const isManager = role === 'manager'

  return (
    <div className="space-y-7">
      {/* Greeting */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Selamat pagi, {isManager ? 'Manager' : 'Karyawan'}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Berikut ringkasan aktivitas operasional hari ini.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600">
          <CalendarDays size={16} className="text-blue-600" />
          {new Date().toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard key={item.title} item={item} />
        ))}
      </div>

      {/* Shift */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Shift Hari Ini</h3>
              <p className="mt-1 text-sm text-slate-500">
                Ringkasan jadwal kerja
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Clock size={20} />
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: 'Shift Pagi', time: '07.00 – 15.00', total: '8 Karyawan' },
              { label: 'Shift Siang', time: '12.00 – 20.00', total: '6 Karyawan' },
              { label: 'Shift Malam', time: '15.00 – 23.00', total: '4 Karyawan' },
            ].map((shift) => (
              <div
                key={shift.label}
                className="rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <p className="text-xs font-semibold text-slate-500">{shift.label}</p>
                <p className="mt-3 text-base font-bold text-slate-900">{shift.time}</p>
                <p className="mt-2 text-xs text-slate-400">{shift.total}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Activity size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Status Operasional</h3>
              <p className="text-xs text-slate-400">Kondisi saat ini</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-xl bg-emerald-50 p-4">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <div>
              <p className="text-sm font-semibold text-emerald-700">Operasional</p>
              <p className="mt-1 text-xs text-emerald-600">
                Sistem berjalan normal
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-b border-slate-100 pb-4 text-sm">
            <span className="text-slate-500">Karyawan hadir</span>
            <span className="font-semibold text-slate-800">18 / 24</span>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-slate-500">Aktivitas</span>
            <span className="font-semibold text-emerald-600">Normal</span>
          </div>
        </div>
      </div>

      {/* Attendance */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h3 className="font-bold text-slate-900">Kehadiran Karyawan</h3>
              <p className="mt-1 text-xs text-slate-400">
                Aktivitas absensi hari ini
              </p>
            </div>

            <button className="text-xs font-semibold text-blue-600 hover:text-blue-800">
              Lihat semua
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="bg-slate-50 text-xs text-slate-500">
                  <th className="px-5 py-3 font-medium">Nama</th>
                  <th className="px-5 py-3 font-medium">Posisi</th>
                  <th className="px-5 py-3 font-medium">Jam Masuk</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {attendance.map((person) => (
                  <tr key={person.name} className="border-t border-slate-100">
                    <td className="px-5 py-4 text-sm font-medium text-slate-800">
                      {person.name}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {person.role}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {person.time}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          person.status === 'Hadir'
                            ? 'bg-emerald-50 text-emerald-700'
                            : person.status === 'Terlambat'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {person.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Stok Menipis</h3>
              <p className="mt-1 text-xs text-slate-400">Perlu perhatian</p>
            </div>

            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <AlertTriangle size={19} />
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {stock.map((item) => {
              const isLow = item.current <= item.minimum

              return (
                <div key={item.name}>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">
                      {item.name}
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        isLow ? 'text-orange-600' : 'text-emerald-600'
                      }`}
                    >
                      {item.current} {item.unit}
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        isLow ? 'bg-orange-500' : 'bg-emerald-500'
                      }`}
                      style={{
                        width: `${Math.min((item.current / Math.max(item.minimum * 2, 1)) * 100, 100)}%`,
                      }}
                    />
                  </div>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Minimum {item.minimum} {item.unit}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-6">
          <h3 className="font-bold text-slate-900">Aktivitas Terbaru</h3>
          <p className="mt-1 text-xs text-slate-400">
            Ringkasan aktivitas sistem
          </p>
        </div>

        <div className="space-y-5">
          {activities.map((activity, index) => (
            <div key={index} className="flex gap-4">
              <div className="relative flex flex-col items-center">
                <div className={`h-2.5 w-2.5 rounded-full ${activity.color}`} />
                {index !== activities.length - 1 && (
                  <div className="absolute top-3 h-12 w-px bg-slate-200" />
                )}
              </div>

              <div className="flex-1 pb-2">
                <div className="flex flex-col justify-between gap-1 sm:flex-row">
                  <p className="text-sm font-semibold text-slate-800">
                    {activity.title}
                  </p>
                  <p className="text-xs text-slate-400">{activity.time}</p>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {activity.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {!isManager && (
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <div className="flex items-center gap-3">
            <Coffee className="text-blue-600" size={20} />
            <div>
              <p className="text-sm font-semibold text-blue-900">
                Semangat menjalani shift hari ini!
              </p>
              <p className="mt-1 text-xs text-blue-700">
                Jangan lupa periksa jadwal dan SOP sebelum memulai pekerjaan.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
