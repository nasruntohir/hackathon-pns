
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Boxes,
  ShieldCheck,
  LockKeyhole,
  Mail,
  UserRound,
  Check,
} from 'lucide-react'

export default function Login() {
  const { role } = useParams()
  const navigate = useNavigate()

  const isManager = role === 'manager'
  const roleName = isManager ? 'Manager' : 'Karyawan'

  const [identity, setIdentity] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [captchaChecked, setCaptchaChecked] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = (e) => {
    e.preventDefault()
    setError('')

    if (!identity.trim()) {
      setError('Nama atau email wajib diisi.')
      return
    }

    if (!password.trim()) {
      setError('Password wajib diisi.')
      return
    }

    if (!captchaChecked) {
      setError('Silakan selesaikan verifikasi CAPTCHA terlebih dahulu.')
      return
    }

    setLoading(true)

    // DEMO LOGIN - BELUM TERHUBUNG KE LARAVEL
    setTimeout(() => {
      localStorage.setItem('demo-role', role)

      navigate(isManager ? '/manager' : '/employee', {
        replace: true,
      })
    }, 500)
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f7f9fc]">

      {/* Background Decoration */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-100/50 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-indigo-100/40 blur-[100px]" />

      {/* Left Panel */}
      <div className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#102747] p-12 text-white lg:flex xl:p-16">

        {/* Background Decoration */}
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/5" />
        <div className="absolute -right-16 -top-16 h-80 w-80 rounded-full border border-white/5" />
        <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />

        {/* Logo */}
        <Link
          to="/"
          className="relative z-10 flex w-fit items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#102747]">
            <Boxes size={22} strokeWidth={2.2} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Operia
            </h1>
            <p className="text-[9px] font-medium tracking-[2px] text-blue-200">
              OPERATION MANAGEMENT
            </p>
          </div>
        </Link>

        {/* Hero Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-lg"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <ShieldCheck size={14} className="text-blue-300" />
            <span className="text-xs font-medium text-blue-100">
              Sistem Manajemen Operasional
            </span>
          </div>

          <h2 className="text-4xl font-semibold leading-[1.2] tracking-tight xl:text-5xl">
            Operasional lebih teratur.
            <span className="mt-2 block text-blue-300">
              Kerja lebih efisien.
            </span>
          </h2>

          <p className="mt-6 max-w-md text-sm leading-7 text-slate-300">
            Kelola kehadiran, persediaan, SOP, dan aktivitas operasional
            dalam satu platform yang dirancang untuk memudahkan tim Anda.
          </p>

          {/* Feature List */}
          <div className="mt-10 space-y-5">
            {[
              'Pemantauan operasional dalam satu dashboard',
              'Pengelolaan stok dan kebutuhan bahan',
              'Sistem kehadiran karyawan yang terintegrasi',
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-400/15 text-blue-300">
                  <Check size={14} />
                </div>

                <span className="text-sm text-slate-300">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400">
          <p>© 2026 Operia Management System</p>
          <p>Secure Workspace</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="relative flex min-h-screen flex-1 items-center justify-center px-5 py-10 sm:px-10">

        <motion.div
          initial={{ opacity: 0, y: 18, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[440px]"
        >

          {/* Mobile Logo */}
          <div className="mb-10 flex justify-center lg:hidden">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102747] text-white">
                <Boxes size={22} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Operia
                </h1>

                <p className="text-[9px] font-medium tracking-[2px] text-slate-400">
                  OPERATION MANAGEMENT
                </p>
              </div>
            </Link>
          </div>

          {/* Back Button */}
          <Link
            to="/select-role"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft size={16} />
            Kembali
          </Link>

          {/* Heading */}
          <div className="mb-8">
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${
                isManager
                  ? 'bg-blue-50 text-blue-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <LockKeyhole size={22} />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Selamat datang kembali
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Silakan login ke akun{' '}
              <span className="font-semibold text-slate-700">
                {roleName}
              </span>{' '}
              Anda untuk melanjutkan.
            </p>
          </div>

          {/* Role Badge */}
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border p-4 ${
              isManager
                ? 'border-blue-100 bg-blue-50/70'
                : 'border-emerald-100 bg-emerald-50/70'
            }`}
          >
            <div>
              <p className="text-xs text-slate-500">
                Login sebagai
              </p>

              <p
                className={`mt-1 text-sm font-semibold ${
                  isManager
                    ? 'text-blue-700'
                    : 'text-emerald-700'
                }`}
              >
                {roleName}
              </p>
            </div>

            <div
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                isManager
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isManager ? 'Management' : 'Employee'}
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">

            {/* Identity */}
            <div>
              <label
                htmlFor="identity"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nama atau Email
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="identity"
                  type="text"
                  autoComplete="username"
                  placeholder="Masukkan nama atau email"
                  value={identity}
                  onChange={(e) => {
                    setIdentity(e.target.value)
                    setError('')
                  }}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            {/* CAPTCHA */}
            <div>
              <div
                onClick={() => {
                  setCaptchaChecked(!captchaChecked)
                  setError('')
                }}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-all duration-200 ${
                  captchaChecked
                    ? 'border-blue-200 bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  aria-label="Verifikasi CAPTCHA"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                    captchaChecked
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {captchaChecked && <Check size={15} strokeWidth={3} />}
                </button>

                <span className="flex-1 text-sm text-slate-700">
                  Saya bukan robot
                </span>

                <div className="flex flex-col items-center">
                  <ShieldCheck
                    size={26}
                    className="text-slate-400"
                  />
                  <span className="text-[9px] text-slate-400">
                    CAPTCHA
                  </span>
                </div>
              </div>

              <p className="mt-2 text-[11px] text-slate-400">
                Verifikasi diperlukan untuk keamanan login.
              </p>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {error}
              </motion.div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`group flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70 ${
                isManager
                  ? 'bg-blue-600 shadow-blue-600/15 hover:bg-blue-700 hover:shadow-blue-600/20'
                  : 'bg-emerald-600 shadow-emerald-600/15 hover:bg-emerald-700 hover:shadow-emerald-600/20'
              }`}
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Memproses login...
                </>
              ) : (
                <>
                  Login ke Dashboard
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Register */}
          <div className="mt-7 text-center">
            <p className="text-sm text-slate-500">
              Belum memiliki akun?{' '}
              <Link
                to="/register"
                className="font-semibold text-blue-600 transition hover:text-blue-700"
              >
                Daftar sekarang
              </Link>
            </p>
          </div>

          {/* Security Footer */}
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={15} />
            <span>Login aman dengan sistem verifikasi</span>
          </div>

        </motion.div>
      </div>
    </div>
  )
}
