import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, ArrowRight, UserRound } from 'lucide-react'
import { LogoMark, focusRing } from './AuthParts'

// id 'employee' dipetakan ke peran karyawan oleh resolveRole() di birona-auth.js
const roles = [
  {
    id: 'manager',
    title: 'Manager',
    description: 'Kelola operasional, karyawan, stok, laporan, dan SOP.',
  },
  {
    id: 'employee',
    title: 'Karyawan',
    description: 'Akses jadwal kerja, absensi, SOP, dan inventaris.',
  },
]

// Gelombang biru di bagian bawah (menyeberang dari panel gelap ke area putih)
function Waves() {
  return (
    <svg
      viewBox="0 0 1440 400"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 z-0 h-[28%] w-full lg:h-[44%]"
    >
      <defs>
        <linearGradient id="sr1" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#4a86c3" />
          <stop offset="0.55" stopColor="#a9c8e6" />
          <stop offset="1" stopColor="#eaf1f9" />
        </linearGradient>
        <linearGradient id="sr2" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#3f7dbb" />
          <stop offset="0.6" stopColor="#8fb5e0" />
          <stop offset="1" stopColor="#d5e4f3" />
        </linearGradient>
        <linearGradient id="sr3" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a5ba6" />
          <stop offset="1" stopColor="#4a86c3" />
        </linearGradient>
      </defs>
      <path d="M0 110C200 30 430 150 710 232c290 84 540 30 730-112V400H0z" fill="url(#sr1)" opacity="0.85" />
      <path d="M0 200C220 170 480 262 760 302c290 40 490 28 680-44V400H0z" fill="url(#sr2)" opacity="0.95" />
      <path d="M0 292C250 270 520 340 800 366c250 22 450 16 640-16V400H0z" fill="url(#sr3)" />
    </svg>
  )
}

export default function SelectRole() {
  const navigate = useNavigate()

  return (
    <main className="font-body relative min-h-screen overflow-hidden bg-white text-[#1c1463]">
      {/* Panel gelap diagonal (desktop) */}
      <div
        aria-hidden="true"
        className="grad-brand absolute inset-y-0 left-0 hidden w-[54%] lg:block"
        style={{ clipPath: 'polygon(0 0, 100% 0, 81.5% 100%, 0 100%)' }}
      />

      <Waves />

      <button
        type="button"
        onClick={() => navigate('/')}
        className={`absolute left-4 top-5 z-20 inline-flex items-center gap-3 rounded-md text-sm text-white transition-opacity duration-300 hover:opacity-75 sm:left-8 sm:top-7 ${focusRing}`}
      >
        <ArrowLeft size={18} />
        Kembali
      </button>

      <div className="relative z-10 grid min-h-screen lg:grid-cols-[54%_46%]">
        {/* Kiri: brand */}
        <section className="relative px-5 pb-8 pt-20 text-white lg:px-14 lg:pb-0 lg:pt-28 xl:px-20">
          <div aria-hidden="true" className="grad-brand absolute inset-0 lg:hidden" />
          <div className="relative flex items-center gap-4 lg:gap-6">
            <LogoMark className="h-14 w-16 text-white lg:h-24 lg:w-28" />
            <span className="text-3xl font-bold tracking-wide lg:text-5xl">BIRONA</span>
          </div>
          <p className="relative mt-3 max-w-[16rem] text-lg font-medium leading-snug lg:mt-4 lg:text-2xl">
            Manage Your Business Smarter.
          </p>
        </section>

        {/* Kanan: pilih peran */}
        <section className="flex items-center justify-center px-5 py-10 lg:px-8 lg:py-16">
          <div className="w-full max-w-[34rem] text-center">
            <LogoMark className="mx-auto h-10 w-12 text-[#1c1463]" />

            <p className="mt-6 text-xs font-medium uppercase tracking-wide text-[#0a63c9]">
              Selamat datang kembali
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1c1463] sm:text-4xl">
              Masuk ke akun Anda
            </h1>
            <p className="mt-3 text-xs text-black">Pilih jenis akun untuk melanjutkan.</p>

            <div className="mt-8 grid gap-4 text-left sm:grid-cols-2 sm:gap-5">
              {roles.map((role, index) => (
                <motion.button
                  key={role.id}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.4 }}
                  whileHover={{ y: -5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate(`/login/${role.id}`)}
                  className={`fx-card group rounded-2xl bg-[#d3e2fc] p-5 text-left ${focusRing}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1c1463] text-white">
                    <UserRound size={20} />
                  </span>

                  <h2 className="mt-5 text-xl font-bold text-[#1c1463]">{role.title}</h2>
                  <p className="mt-1.5 text-[11px] leading-4 text-[#1c1463]">{role.description}</p>

                  <span className="mt-7 flex items-center justify-between text-xs font-bold text-[#0a63c9]">
                    Masuk sebagai {role.title}
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </span>
                </motion.button>
              ))}
            </div>

            <p className="mt-10 text-xs text-black">
              Akses hanya tersedia untuk akun yang telah terdaftar.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}