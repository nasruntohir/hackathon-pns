import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, ShieldCheck, UserRound } from 'lucide-react'

const roles = [
  {
    id: 'manager',
    title: 'Manager',
    description: 'Kelola operasional, karyawan, stok, laporan, dan SOP.',
    icon: ShieldCheck,
  },
  {
    id: 'employee',
    title: 'Karyawan',
    description: 'Akses jadwal kerja, absensi, SOP, dan inventaris.',
    icon: UserRound,
  },
]

export default function SelectRole() {
  const navigate = useNavigate()

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-5 py-12">
      <div className="w-full max-w-3xl">
        <button
          onClick={() => navigate('/')}
          className="mb-10 flex items-center gap-2 text-sm text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Kembali
        </button>

        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#163a6b] text-white shadow-lg shadow-blue-900/15">
            <ShieldCheck size={28} />
          </div>

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Selamat datang kembali
          </p>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Masuk ke akun Anda
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Pilih jenis akun untuk melanjutkan.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {roles.map((role, index) => {
            const Icon = role.icon

            return (
              <motion.button
                key={role.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.4 }}
                whileHover={{ y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`/login/${role.id}`)}
                className="group rounded-2xl border border-slate-200 bg-white p-7 text-left shadow-sm transition hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-[#163a6b] group-hover:text-white">
                    <Icon size={23} />
                  </div>

                  <ArrowRight className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                </div>

                <h2 className="mt-7 text-xl font-bold text-slate-900">
                  {role.title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {role.description}
                </p>

                <span className="mt-7 inline-flex text-sm font-semibold text-blue-700">
                  Masuk sebagai {role.title}
                </span>
              </motion.button>
            )
          })}
        </div>

        <p className="mt-10 text-center text-xs text-slate-400">
          Akses hanya tersedia untuk akun yang telah terdaftar.
        </p>
      </div>
    </main>
  )
}
