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

/* Latar desktop: panel gelap miring + gelombang biru.
   Koordinat mengikuti frame Figma (877 x 575) dan di-scale otomatis mengikuti layar. */
function DesktopBackdrop() {
  return (
    <svg
      viewBox="0 0 877 575"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
    >
      <defs>
        <radialGradient id="srPanel" gradientUnits="userSpaceOnUse" cx="468" cy="-20" r="560">
          <stop offset="0" stopColor="#17104a" />
          <stop offset="0.5" stopColor="#261a80" />
          <stop offset="1" stopColor="#3e29b5" />
        </radialGradient>
        <linearGradient id="srPale" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#cfe0f1" />
          <stop offset="1" stopColor="#eef4fa" />
        </linearGradient>
        <linearGradient id="srL1" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor="#6fa0d8" stopOpacity="0.4" />
          <stop offset="1" stopColor="#8fb5e6" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="srL2" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor="#5a93d0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#7aa8de" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="srL3" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#3f7dbf" />
          <stop offset="1" stopColor="#4a8ac6" />
        </linearGradient>
        <linearGradient id="srL4" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a5ba6" />
          <stop offset="1" stopColor="#3b78b8" />
        </linearGradient>
        <radialGradient id="srGlow">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Panel gelap dengan tepi miring */}
      <polygon points="0,0 468,0 378,575 0,575" fill="url(#srPanel)" />

      {/* Area biru pucat di kanan bawah */}
      <path d="M388 512C430 472 520 452 620 463C720 474 820 520 877 570V575H388Z" fill="url(#srPale)" />
      <ellipse cx="440" cy="432" rx="95" ry="26" transform="rotate(-14 440 432)" fill="url(#srGlow)" />

      {/* Lapisan gelombang */}
      <path d="M0 245C130 285 250 330 340 395C400 438 440 500 470 575H0Z" fill="url(#srL1)" />
      <path d="M0 330C110 365 230 410 330 455C400 487 450 530 490 575H0Z" fill="url(#srL2)" />
      <path d="M0 400C120 420 250 470 380 500C450 517 520 545 575 575H0Z" fill="url(#srL3)" />
      <path d="M0 507C120 507 260 540 380 530C440 525 500 545 522 575H0Z" fill="url(#srL4)" />
    </svg>
  )
}

export default function SelectRole() {
  const navigate = useNavigate()

  return (
    <main className="font-body relative min-h-screen overflow-hidden bg-white text-[15px] text-[#1c1463] lg:text-[clamp(10px,1.14vw,19px)]">
      <DesktopBackdrop />

      <button
        type="button"
        onClick={() => navigate('/')}
        className={`absolute left-4 top-5 z-20 inline-flex items-center gap-[0.9em] rounded-md text-sm text-white transition-opacity duration-300 hover:opacity-75 lg:left-[3em] lg:top-[1.9em] lg:text-[1.2em] ${focusRing}`}
      >
        <ArrowLeft className="h-[1.4em] w-[1.4em]" />
        Kembali
      </button>

      <div className="relative z-10 grid min-h-screen lg:grid-cols-[53.4%_46.6%]">
        {/* Kiri: brand */}
        <section className="relative px-5 pb-8 pt-20 text-white lg:px-0 lg:pb-0 lg:pl-[5.8em] lg:pt-[11em]">
          <div aria-hidden="true" className="grad-brand absolute inset-0 lg:hidden" />

          <div className="relative flex items-center gap-4 lg:gap-[2.3em]">
            <LogoMark className="h-14 w-16 text-white lg:h-[8.6em] lg:w-[10.4em]" />
            <span className="text-3xl font-bold tracking-wide lg:text-[3.8em] lg:leading-none">
              BIRONA
            </span>
          </div>
          <p className="relative mt-3 max-w-[16rem] text-lg font-medium leading-snug lg:mt-[0.6em] lg:max-w-[10.8em] lg:text-[1.8em] lg:leading-[1.3]">
            Manage Your Business Smarter.
          </p>
        </section>

        {/* Kanan: pilih peran */}
        <section className="flex items-center justify-center px-5 py-10 lg:px-0 lg:py-0 lg:pb-[2em] lg:pr-[3.6em]">
          <div className="w-full max-w-[34rem] text-center lg:w-auto lg:max-w-none">
            <LogoMark className="mx-auto h-10 w-12 text-[#1c1463] lg:h-[3.7em] lg:w-[4.5em]" />

            <p className="mt-5 text-xs font-medium uppercase tracking-wide text-[#0b6bc0] lg:mt-[1.5em] lg:text-[1.1em]">
              Selamat datang kembali
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1c1463] sm:text-4xl lg:mt-[0.4em] lg:text-[2.4em] lg:leading-tight">
              Masuk ke akun Anda
            </h1>
            <p className="mt-3 text-xs text-black lg:mt-[0.9em] lg:text-[0.9em]">
              Pilih jenis akun untuk melanjutkan.
            </p>

            <div className="mt-8 grid gap-4 text-left sm:grid-cols-2 sm:gap-5 lg:mt-[2.1em] lg:grid-cols-[16.2em_16.2em] lg:gap-[2.6em]">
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
                  className={`group flex flex-col rounded-2xl bg-[#d3e2fc] p-5 text-left shadow-[0_4px_8px_rgba(28,20,99,0.22)] lg:h-[14.8em] lg:rounded-[1.9em] lg:px-[1.7em] lg:pb-[1.7em] lg:pt-[1.4em] ${focusRing}`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1c1463] text-white lg:h-[3.2em] lg:w-[3.2em] lg:rounded-[0.8em]">
                    <UserRound className="h-5 w-5 lg:h-[1.7em] lg:w-[1.7em]" />
                  </span>

                  <h2 className="mt-5 text-xl font-bold text-[#1c1463] lg:mt-[1em] lg:text-[1.4em] lg:leading-tight">
                    {role.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-4 text-[#1c1463] lg:mt-[0.5em] lg:text-[0.8em] lg:leading-[1.35]">
                    {role.description}
                  </p>

                  <span className="mt-6 flex items-center justify-between text-xs font-bold text-[#0a63c9] lg:mt-auto lg:text-[0.9em]">
                    Masuk sebagai {role.title}
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 lg:h-[1.5em] lg:w-[1.5em]" />
                  </span>
                </motion.button>
              ))}
            </div>

            <p className="mt-10 text-xs text-black lg:mt-[3.6em] lg:text-[0.8em]">
              Akses hanya tersedia untuk akun yang telah terdaftar.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}