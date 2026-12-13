
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  Mail,
  Phone,
  UserRound,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import { registerMember, saveSession } from '../service/memberService'

export default function MemberRegister() {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [verified, setVerified] = useState(false)
  const [captchaChecked, setCaptchaChecked] = useState(false)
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

  const handleSendOtp = () => {
    if (!formData.email || !formData.email.includes('@')) {
      setError('Masukkan alamat email yang valid terlebih dahulu.')
      return
    }

    setOtpSent(true)
    setVerified(false)
    setError('')
  }

  const handleVerifyOtp = () => {
    // OTP demo untuk pengembangan frontend.
    // Nantinya akan diganti dengan Firebase Authentication.
    if (otp === '123456') {
      setVerified(true)
      setError('')
    } else {
      setError('Kode OTP tidak sesuai. Gunakan kode demo 123456.')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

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

    if (!verified) {
      setError('Silakan verifikasi OTP terlebih dahulu.')
      return
    }

    if (!captchaChecked) {
      setError('Silakan konfirmasi verifikasi keamanan.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      const session = await registerMember({
        name: formData.name.trim(),
        email: formData.email.trim(),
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
    'h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#b18c45] focus:ring-4 focus:ring-[#d7b56d]/10'

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f6f7f9]">
      {/* Left Panel */}
      <div className="relative hidden w-[43%] flex-col justify-between overflow-hidden bg-[#102b50] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-32 -top-32 h-[450px] w-[450px] rounded-full border border-white/[0.07]" />
        <div className="absolute -bottom-32 -left-20 h-[400px] w-[400px] rounded-full border border-[#d7b56d]/10" />

        <Link to="/" className="relative z-10 flex items-center gap-3">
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

        <div className="relative z-10 max-w-lg">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#e0bd75]">
            Become a Member
          </p>

          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
            Setiap transaksi punya
            <span className="block text-[#e0bd75]">keuntungannya.</span>
          </h2>

          <p className="mt-6 max-w-md text-sm leading-7 text-white/60">
            Mulai perjalanan membership Anda bersama BIRONA. Kumpulkan poin,
            nikmati benefit, dan dapatkan pengalaman yang lebih personal.
          </p>

          <div className="mt-10 space-y-5">
            {[
              'Kumpulkan poin dari setiap transaksi',
              'Nikmati reward dan benefit eksklusif',
              'Pantau riwayat pesanan dalam satu tempat',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 size={18} className="text-[#e0bd75]" />
                <span className="text-sm text-white/75">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-white/35">
          © {new Date().getFullYear()} BIRONA. All rights reserved.
        </p>
      </div>

      {/* Registration Form */}
      <div className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[470px]"
        >
          <Link
            to="/member/login"
            className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-[#102b50]"
          >
            <ArrowLeft size={15} />
            Kembali ke halaman login
          </Link>

          <div className="mb-7 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102b50] text-[#e0bd75]">
                <Crown size={21} />
              </div>
              <h1 className="text-xl font-extrabold tracking-[0.15em] text-[#102b50]">
                BIRONA
              </h1>
            </div>
          </div>

          <div className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#b18c45]">
              Create Your Account
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#102b50]">
              Daftar sebagai member
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Lengkapi informasi berikut untuk membuat akun BIRONA Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label htmlFor="name" className="mb-2 block text-xs font-bold text-slate-700">
                Nama Lengkap
              </label>
              <div className="relative">
                <UserRound size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Nama lengkap Anda"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="mb-2 block text-xs font-bold text-slate-700">
                Alamat Email
              </label>
              <div className="relative">
                <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="nama@email.com"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="mb-2 block text-xs font-bold text-slate-700">
                Nomor WhatsApp
              </label>
              <div className="relative">
                <Phone size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="08xxxxxxxxxx"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-xs font-bold text-slate-700">
                Password
              </label>
              <div className="relative">
                <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimal 8 karakter"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-xs font-bold text-slate-700">
                Konfirmasi Password
              </label>
              <div className="relative">
                <LockKeyhole size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Ulangi password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* OTP */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-700">Verifikasi Email</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {verified
                      ? 'Email berhasil diverifikasi.'
                      : 'Verifikasi email untuk melanjutkan.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={verified}
                  className="rounded-lg bg-[#102b50] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#173d6c] disabled:bg-emerald-600"
                >
                  {verified ? 'Terverifikasi' : otpSent ? 'Kirim Ulang OTP' : 'Kirim OTP'}
                </button>
              </div>

              {otpSent && !verified && (
                <div className="mt-4">
                  <input
                    value={otp}
                    onChange={(event) => setOtp(event.target.value)}
                    placeholder="Masukkan kode OTP"
                    maxLength={6}
                    inputMode="numeric"
                    className="h-11 w-full rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-[#b18c45]"
                  />
                  <p className="mt-2 text-[10px] text-slate-400">
                    Kode demo frontend: <strong>123456</strong>
                  </p>
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="mt-3 w-full rounded-lg border border-[#102b50]/20 py-2.5 text-xs font-bold text-[#102b50] hover:bg-slate-50"
                  >
                    Verifikasi OTP
                  </button>
                </div>
              )}

              {verified && (
                <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-600">
                  <ShieldCheck size={16} />
                  Email berhasil diverifikasi
                </div>
              )}
            </div>

            {/* Captcha */}
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <input
                type="checkbox"
                checked={captchaChecked}
                onChange={(event) => setCaptchaChecked(event.target.checked)}
                className="h-5 w-5 accent-[#102b50]"
              />
              <span className="flex-1 text-xs font-medium text-slate-600">
                Saya bukan robot
              </span>
              <ShieldCheck size={22} className="text-[#102b50]" />
            </label>

            {error && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b50] text-sm font-bold text-white shadow-lg shadow-[#102b50]/15 transition hover:bg-[#173d6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Memproses...' : 'Buat Akun Member'}
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Sudah memiliki akun?{' '}
            <Link to="/member/login" className="font-bold text-[#a47e37] hover:text-[#102b50]">
              Masuk sekarang
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
