
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import { loginMember, saveSession } from '../service/memberService'

export default function MemberLogin() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [captchaChecked, setCaptchaChecked] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    if (!formData.email || !formData.password) {
      setError('Email dan password wajib diisi.')
      return
    }

    if (!captchaChecked) {
      setError('Silakan konfirmasi verifikasi keamanan terlebih dahulu.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      const session = await loginMember({
        email: formData.email.trim(),
        password: formData.password,
      })

      saveSession(session)

      const redirect = searchParams.get('redirect')
      const target =
        redirect && redirect.startsWith('/member/')
          ? redirect
          : '/member/dashboard'

      navigate(target, { replace: true })
    } catch (loginError) {
      setError(getErrorMessage(loginError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f6f7f9]">
      {/* Left Visual Panel */}
      <div className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#102b50] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/[0.07]" />
        <div className="absolute -right-24 -top-24 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
        <div className="absolute -bottom-40 -left-20 h-[450px] w-[450px] rounded-full border border-[#d7b56d]/10" />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d7b56d] text-[#102b50]">
              <Crown size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-[0.18em]">
                BIRONA
              </h1>
              <p className="text-[9px] font-semibold tracking-[0.25em] text-[#d7b56d]">
                MEMBER EXPERIENCE
              </p>
            </div>
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 max-w-lg"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d7b56d]/30 bg-[#d7b56d]/10 px-4 py-2 text-xs font-semibold text-[#e6c77f]">
            <Sparkles size={14} />
            Exclusive Member Experience
          </div>

          <h2 className="text-4xl font-bold leading-[1.2] tracking-tight xl:text-5xl">
            Lebih dari sekadar pelanggan.
            <span className="mt-2 block text-[#e0bd75]">
              Jadilah bagian dari BIRONA.
            </span>
          </h2>

          <p className="mt-6 max-w-md text-sm leading-7 text-white/60">
            Nikmati pengalaman yang lebih personal, kumpulkan poin dari setiap
            transaksi, dan dapatkan berbagai keuntungan eksklusif sebagai
            member BIRONA.
          </p>

          <div className="mt-12 max-w-sm rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                  Membership privilege
                </p>
                <p className="mt-2 text-lg font-bold">Your rewards await.</p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#d7b56d] text-[#102b50]">
                <Crown size={25} />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-white/55">
              <ShieldCheck size={15} className="text-[#e0bd75]" />
              Personalized rewards and exclusive benefits
            </div>
          </div>
        </motion.div>

        <p className="relative z-10 text-[11px] text-white/35">
          © {new Date().getFullYear()} BIRONA. All rights reserved.
        </p>
      </div>

      {/* Right Login Panel */}
      <div className="relative flex min-h-screen flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="absolute left-0 top-0 h-72 w-72 rounded-full bg-[#d7b56d]/[0.08] blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[440px]"
        >
          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-[#102b50]"
          >
            <ArrowLeft size={15} />
            Kembali ke halaman utama
          </Link>

          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102b50] text-[#e0bd75]">
                <Crown size={21} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold tracking-[0.15em] text-[#102b50]">
                  BIRONA
                </h1>
                <p className="text-[9px] font-semibold tracking-[0.2em] text-[#b18c45]">
                  MEMBER EXPERIENCE
                </p>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#102b50]/[0.07] text-[#102b50]">
              <LockKeyhole size={23} />
            </div>

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#b18c45]">
              Welcome Back
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-[#102b50]">
              Masuk ke akun Anda
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Masuk untuk melihat poin, benefit, dan riwayat transaksi
              membership Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-bold text-slate-700"
              >
                Alamat Email
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#b18c45] focus:ring-4 focus:ring-[#d7b56d]/10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-bold text-slate-700"
                >
                  Password
                </label>

                <button
                  type="button"
                  className="text-[11px] font-semibold text-[#a47e37] hover:text-[#102b50]"
                  onClick={() =>
                    setError('Fitur lupa password akan tersedia setelah Firebase terhubung.')
                  }
                >
                  Lupa password?
                </button>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#b18c45] focus:ring-4 focus:ring-[#d7b56d]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#102b50]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* CAPTCHA Simulation */}
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#d7b56d]">
              <input
                type="checkbox"
                checked={captchaChecked}
                onChange={(event) => setCaptchaChecked(event.target.checked)}
                className="h-5 w-5 accent-[#102b50]"
              />

              <span className="flex-1 text-xs font-medium text-slate-600">
                Saya bukan robot
              </span>

              <div className="text-right">
                <ShieldCheck size={23} className="ml-auto text-[#102b50]" />
                <p className="mt-1 text-[9px] font-bold text-slate-400">
                  BIRONA VERIFY
                </p>
              </div>
            </label>

            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-600">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b50] text-sm font-bold text-white shadow-lg shadow-[#102b50]/15 transition hover:bg-[#173d6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Memproses...' : 'Masuk ke Member Area'}
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[10px] font-medium text-slate-400">
              BELUM MENJADI MEMBER?
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Link
            to="/member/register"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#102b50]/20 bg-white text-sm font-bold text-[#102b50] transition hover:border-[#d7b56d] hover:bg-[#d7b56d]/[0.06]"
          >
            Daftar Member Baru
            <ArrowRight size={16} />
          </Link>

          <p className="mt-8 text-center text-[10px] leading-5 text-slate-400">
            Dengan masuk, Anda menyetujui ketentuan layanan dan kebijakan
            privasi BIRONA.
          </p>
        </motion.div>
      </div>
        </div>
  )
}
