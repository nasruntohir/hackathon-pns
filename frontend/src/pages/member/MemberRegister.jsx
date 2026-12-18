import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import { registerMember, saveSession } from '../service/memberService'
import { LogoMark } from '../auth/AuthParts'

const CURRENT_YEAR = new Date().getFullYear()

const memberPerks = [
  'Kumpulkan poin dari setiap transaksi',
  'Nikmati reward dan benefit eksklusif',
  'Pantau riwayat pesanan dalam satu tempat',
]

const staggerContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.09, delayChildren: 0.05 },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
}

function MemberWave() {
  return (
    <svg
      viewBox="0 0 600 170"
      preserveAspectRatio="xMinYMax slice"
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 h-40 w-full"
    >
      <path d="M0 95C110 60 230 100 340 170H0z" fill="#4a86c3" opacity="0.55" />
      <path d="M0 125C90 105 190 130 270 170H0z" fill="#8fb5f1" opacity="0.5" />
      <path d="M0 148C60 140 120 150 170 170H0z" fill="#2f68ad" opacity="0.7" />
    </svg>
  )
}

export default function MemberRegister() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (
      !formData.name ||
      !formData.email ||
      !formData.phone ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError('Semua kolom wajib diisi.')
      return
    }

    if (formData.password.length < 8) {
      setError('Password minimal 8 karakter.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      const session = await registerMember({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
      })

      saveSession(session)
      navigate('/member/dashboard', { replace: true })
    } catch (registerError) {
      setError(getErrorMessage(registerError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'fx-input h-12 w-full rounded-xl pl-11 text-sm text-white'

  return (
    <main className="font-body relative min-h-[100dvh] overflow-hidden bg-[#f6f7f9] lg:grid lg:grid-cols-2">
      <aside className="grad-brand relative hidden flex-col overflow-hidden p-10 text-white lg:flex xl:p-12">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-white/[0.07]"
            animate={
              reduceMotion ? undefined : { rotate: [0, 18, 0], scale: [1, 1.03, 1] }
            }
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -right-24 -top-24 h-[360px] w-[360px] rounded-full border border-white/[0.09]"
            animate={
              reduceMotion ? undefined : { rotate: [0, -14, 0], scale: [1, 1.05, 1] }
            }
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#8fb5f1]/20 blur-3xl"
            animate={
              reduceMotion
                ? undefined
                : { x: [0, 18, 0], y: [0, -14, 0], opacity: [0.65, 0.9, 0.65] }
            }
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-28 right-8 h-56 w-56 rounded-full bg-[#c7c2f4]/20 blur-3xl"
            animate={
              reduceMotion
                ? undefined
                : { x: [0, -16, 0], y: [0, 12, 0], opacity: [0.55, 0.85, 0.55] }
            }
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        <Link to="/" className="relative z-10 flex items-center gap-2">
          <LogoMark className="h-9 w-10 text-white" />
          <span className="text-lg font-bold tracking-tight">BIRONA</span>
        </Link>

        <motion.div
          variants={staggerContainer}
          initial={reduceMotion ? false : 'hidden'}
          animate="show"
          className="relative z-10 my-auto max-w-lg py-10"
        >
          <motion.span
            variants={fadeUp}
            className="fx-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <Sparkles size={14} className="text-amber-400" />
            Become a Member
          </motion.span>

          <motion.h2
            variants={fadeUp}
            className="mt-7 text-4xl font-bold leading-[1.15] tracking-tight xl:text-5xl"
          >
            Setiap transaksi punya
            <span className="mt-1 block text-[#8fb5f1]">keuntungannya.</span>
          </motion.h2>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-md text-sm leading-7 text-white/85"
          >
            Mulai perjalanan membership Anda bersama BIRONA. Kumpulkan poin,
            nikmati benefit, dan dapatkan pengalaman yang lebih personal.
          </motion.p>

          <motion.ul variants={fadeUp} className="mt-7 space-y-3.5">
            {memberPerks.map((perk) => (
              <li
                key={perk}
                className="flex items-center gap-3 text-xs font-medium text-white/95 sm:text-sm"
              >
                <span className="fx-glass flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#8fb5f1]">
                  <CheckCircle2 size={16} />
                </span>
                {perk}
              </li>
            ))}
          </motion.ul>

          <motion.div
            variants={fadeUp}
            className="fx-glass mt-8 flex max-w-sm items-center justify-between gap-4 rounded-2xl p-4"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                Membership privilege
              </p>
              <p className="mt-1 text-base font-bold">Your rewards await.</p>
              <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-white/70">
                <ShieldCheck
                  size={14}
                  className="mt-0.5 shrink-0 text-[#8fb5f1]"
                />
                Personalized rewards and exclusive benefits
              </p>
            </div>

            <motion.div
              animate={
                reduceMotion ? undefined : { rotate: [0, 5, -5, 0], y: [0, -3, 0] }
              }
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1c1463] shadow-lg shadow-black/20"
            >
              <Crown size={24} />
            </motion.div>
          </motion.div>
        </motion.div>

        <MemberWave />

        <div className="relative z-10 flex items-center justify-between text-[11px] text-white/80">
          <span>© {CURRENT_YEAR} BIRONA. All rights reserved.</span>
          <span>Member Workspace</span>
        </div>
      </aside>

      <section className="relative flex min-h-[100dvh] flex-col px-4 py-5 sm:px-8 lg:px-12 lg:py-8">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#c7c2f4]/35 blur-3xl"
            animate={
              reduceMotion
                ? undefined
                : { x: [0, -12, 0], y: [0, 10, 0], scale: [1, 1.08, 1] }
            }
            transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#8fb5f1]/30 blur-3xl"
            animate={
              reduceMotion
                ? undefined
                : { x: [0, 14, 0], y: [0, -10, 0], scale: [1, 1.05, 1] }
            }
            transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute right-1/4 top-1/4 h-32 w-32 rounded-full border border-[#40369d]/10" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <Link
            to="/member/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-[#1d1d47] sm:text-[13px]"
          >
            <ArrowLeft size={15} />
            <span className="sm:hidden">Kembali</span>
            <span className="hidden sm:inline">Kembali ke halaman login</span>
          </Link>

          <span className="flex items-center gap-2 text-[#1c1463] lg:hidden">
            <LogoMark className="h-7 w-8" />
            <span className="text-base font-bold">BIRONA</span>
          </span>
        </div>

        <div className="relative z-10 mx-auto my-6 w-full max-w-[27rem] sm:my-8 lg:my-auto">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
            }
          >
            <div className="relative">
              <div
                className="pointer-events-none absolute -inset-1.5 rounded-[36px] bg-gradient-to-br from-[#8fb5f1]/40 via-[#c7c2f4]/30 to-[#40369d]/30 opacity-70 blur-2xl"
                aria-hidden="true"
              />

              <form
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="grad-brand fx-panel relative overflow-hidden rounded-[32px] p-5 sm:p-6">
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                    animate={
                      reduceMotion ? undefined : { x: ['-150%', '420%'] }
                    }
                    transition={{
                      duration: 7,
                      repeat: Infinity,
                      repeatDelay: 2.5,
                      ease: 'easeInOut',
                    }}
                  />

                  <div className="relative z-10">
                    <motion.span
                      animate={
                        reduceMotion
                          ? undefined
                          : {
                              boxShadow: [
                                '0 0 0 rgba(143,181,241,0)',
                                '0 0 24px rgba(143,181,241,0.35)',
                                '0 0 0 rgba(143,181,241,0)',
                              ],
                            }
                      }
                      transition={{
                        duration: 3.5,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="fx-glass flex h-11 w-11 items-center justify-center rounded-xl text-white"
                    >
                      <LockKeyhole size={20} />
                    </motion.span>

                    <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8fb5f1]">
                      Create Your Account
                    </p>

                    <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
                      Daftar sebagai member
                    </h2>

                    <p className="mt-2 text-xs leading-5 text-white/80">
                      Lengkapi informasi berikut untuk membuat akun BIRONA Anda.
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-[#1c1463]/70 to-white/10 px-4 py-3 shadow-inner">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Sparkles
                          size={16}
                          className="shrink-0 text-amber-400"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] text-white/60">
                            Mendaftar sebagai
                          </p>
                          <p className="truncate text-sm font-bold text-white">
                            Member BIRONA
                          </p>
                        </div>
                      </div>
                      <span className="fx-glass shrink-0 rounded-md px-2.5 py-0.5 text-[10px] font-medium text-white">
                        Member
                      </span>
                    </div>

                      <div className="mt-5 space-y-4">
                        <div>
                          <label
                            htmlFor="name"
                            className="mb-1.5 block pl-3 text-xs font-medium text-white"
                          >
                            Nama Lengkap
                          </label>

                          <div className="relative">
                            <UserRound
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/85"
                            />
                            <input
                              id="name"
                              name="name"
                              value={formData.name}
                              onChange={handleChange}
                              placeholder="Nama lengkap Anda"
                              className={`${inputClass} pr-4`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="email"
                            className="mb-1.5 block pl-3 text-xs font-medium text-white"
                          >
                            Alamat Email
                          </label>

                          <div className="relative">
                            <Mail
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/85"
                            />
                            <input
                              id="email"
                              type="email"
                              name="email"
                              value={formData.email}
                              onChange={handleChange}
                              placeholder="nama@email.com"
                              autoComplete="email"
                              className={`${inputClass} pr-4`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="phone"
                            className="mb-1.5 block pl-3 text-xs font-medium text-white"
                          >
                            Nomor WhatsApp
                          </label>

                          <div className="relative">
                            <Phone
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/85"
                            />
                            <input
                              id="phone"
                              type="tel"
                              name="phone"
                              value={formData.phone}
                              onChange={handleChange}
                              placeholder="08xxxxxxxxxx"
                              autoComplete="tel"
                              className={`${inputClass} pr-4`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="password"
                            className="mb-1.5 block pl-3 text-xs font-medium text-white"
                          >
                            Password
                          </label>

                          <div className="relative">
                            <LockKeyhole
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/85"
                            />
                            <input
                              id="password"
                              type={showPassword ? 'text' : 'password'}
                              name="password"
                              value={formData.password}
                              onChange={handleChange}
                              placeholder="Minimal 8 karakter"
                              autoComplete="new-password"
                              className={`${inputClass} pr-12`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={
                                showPassword
                                  ? 'Sembunyikan password'
                                  : 'Tampilkan password'
                              }
                              aria-pressed={showPassword}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fb5f1]"
                            >
                              {showPassword ? (
                                <EyeOff size={18} />
                              ) : (
                                <Eye size={18} />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="confirmPassword"
                            className="mb-1.5 block pl-3 text-xs font-medium text-white"
                          >
                            Konfirmasi Password
                          </label>

                          <div className="relative">
                            <LockKeyhole
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/85"
                            />
                            <input
                              id="confirmPassword"
                              type={
                                showConfirmPassword ? 'text' : 'password'
                              }
                              name="confirmPassword"
                              value={formData.confirmPassword}
                              onChange={handleChange}
                              placeholder="Ulangi password"
                              autoComplete="new-password"
                              className={`${inputClass} pr-12`}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                              }
                              aria-label={
                                showConfirmPassword
                                  ? 'Sembunyikan konfirmasi password'
                                  : 'Tampilkan konfirmasi password'
                              }
                              aria-pressed={showConfirmPassword}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fb5f1]"
                            >
                              {showConfirmPassword ? (
                                <EyeOff size={18} />
                              ) : (
                                <Eye size={18} />
                              )}
                            </button>
                          </div>
                        </div>

                      </div>

                    {error && (
                      <div
                        role="alert"
                        className="mt-4 rounded-xl border border-red-300/40 bg-red-500/25 px-4 py-3 text-xs leading-5 text-red-50"
                      >
                        {error}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="grad-stat fx-chip group flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition duration-300 hover:brightness-125 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fb5f1]"
                  >
                    {isSubmitting ? 'Mendaftar...' : 'Daftar'}
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </button>
                </div>
              </form>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-semibold tracking-[0.1em] text-slate-400">
                SUDAH MEMILIKI AKUN?
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <Link
              to="/member/login"
              className="fx-hover flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#1c1463]/15 bg-white text-sm font-bold text-[#1c1463] shadow-sm transition hover:border-[#8fb5f1] hover:bg-[#f4f8ff]"
            >
              Masuk ke Akun
              <ArrowRight size={16} />
            </Link>

            <p className="mt-5 flex items-center justify-center gap-2 text-center text-[11px] text-slate-500">
              <ShieldCheck size={15} className="shrink-0 text-amber-500" />
              Akun Member langsung aktif setelah pendaftaran.
            </p>
          </motion.div>
        </div>
      </section>
    </main>
  )
}
