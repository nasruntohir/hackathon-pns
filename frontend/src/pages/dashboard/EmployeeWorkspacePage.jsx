import { motion } from 'motion/react'
import {
  CalendarDays,
  ClipboardCheck,
  Package,
  PackagePlus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'

const pageConfig = {
  Absensi: {
    icon: CalendarDays,
    eyebrow: 'Kehadiran Karyawan',
    description: 'Lakukan absensi menggunakan kamera dan lokasi sesuai ketentuan.',
  },
  'Standar Operasional': {
    icon: ClipboardCheck,
    eyebrow: 'Manajemen SOP',
    description: 'Lihat panduan dan prosedur kerja yang telah diterbitkan manager.',
  },
  'Input Stok': {
    icon: PackagePlus,
    eyebrow: 'Pengelolaan Persediaan',
    description: 'Masukkan data persediaan bahan dan barang.',
  },
  'Lihat Stok': {
    icon: Package,
    eyebrow: 'Inventaris',
    description: 'Lihat ketersediaan barang dan kebutuhan pembelian.',
  },
}

export default function EmployeeWorkspacePage({ title, description }) {
  const config = pageConfig[title] || {
    icon: ClipboardCheck,
    eyebrow: 'Workspace Karyawan',
    description,
  }
  const Icon = config.icon

  return (
    <div className="space-y-5">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.08)]"
      >
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border-4 border-[#eef1ff] bg-[#e7eaff] text-[#3d32a5] shadow-sm">
              <Icon size={23} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7774a8]">
                {config.eyebrow}
              </p>
              <h1 className="mt-1 text-xl font-bold text-[#1d1d47]">{title}</h1>
              <p className="mt-1 text-xs text-slate-500">{config.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                readOnly
                placeholder="Cari data..."
                className="h-9 w-48 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-600 outline-none"
              />
            </div>
            <button className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#3d32a5] shadow-sm">
              <SlidersHorizontal size={14} />
              Filter
            </button>
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-[0_10px_28px_rgba(28,20,99,0.07)]"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
          <div>
            <h2 className="text-base font-bold text-[#25245f]">Ringkasan {title}</h2>
            <p className="mt-1 text-xs text-slate-400">Informasi aktivitas karyawan hari ini</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
            Aktif
          </span>
        </div>

        <div className="grid gap-px bg-slate-100 sm:grid-cols-3">
          {[
            ['Status', 'Siap digunakan'],
            ['Periode', 'Hari ini'],
            ['Akses', 'Karyawan'],
          ].map(([label, value]) => (
            <div key={label} className="bg-white px-5 py-5 sm:px-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
              <p className="mt-2 text-sm font-bold text-[#25245f]">{value}</p>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  )
}
