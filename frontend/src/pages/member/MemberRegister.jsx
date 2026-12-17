import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  MailCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import {
  registerMember,
  resendMemberOtp,
  saveSession,
  verifyMemberOtp,
} from '../service/memberService'

const CURRENT_YEAR = new Date().getFullYear()

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0)
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export default function MemberRegister() {
  const navigate = useNavigate()

  const [step, setStep] = useState('form')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [captchaChecked, setCaptchaChecked] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })

  const [challengeId, setChallengeId] = useState('')
  const [maskedEmail, setMaskedEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [devCode, setDevCode] = useState('')
  const [expiresAt, setExpiresAt] = useState(0)
  const [resendAt, setResendAt] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (step !== 'otp') return undefined

    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [step])

  const expiresLeft =
    step === 'otp' ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0
  const resendLeft =
    step === 'otp' ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0
  const busy = isSubmitting || resendLoading

  function applyChallenge(challenge, message) {
    const current = Date.now()

    setChallengeId(challenge.challengeId)
    setMaskedEmail(challenge.emailMasked)
    setDevCode(challenge.devCode || '')
    setExpiresAt(current + challenge.expiresIn * 1000)
    setResendAt(current + challenge.resendAfter * 1000)
    setNow(current)
    setOtp('')
    setNotice(message)
  }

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
    if (busy) return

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

    if (!captchaChecked) {
      setError('Silakan konfirmasi verifikasi keamanan.')
      return
    }

    setError('')
    setNotice('')
    setIsSubmitting(true)

    try {
      const challenge = await registerMember({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
      })

      applyChallenge(
        challenge,
        'Kode OTP telah dikirim ke email Anda untuk verifikasi pendaftaran.'
      )
      setStep('otp')
      setCaptchaChecked(false)
      setFormData((previous) => ({
        ...previous,
        password: '',
        confirmPassword: '',
      }))
    } catch (registerError) {
      setError(getErrorMessage(registerError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerify = async (event) => {
    event.preventDefault()
    if (busy) return

    setError('')
    setNotice('')

    if (otp.length !== 6) {
      setError('Masukkan 6 digit kode OTP.')
      return
    }

    if (expiresLeft <= 0) {
      setError('Kode OTP sudah kedaluwarsa. Silakan minta kode baru.')
      return
    }

    setIsSubmitting(true)

    try {
      const session = await verifyMemberOtp({
        challengeId,
        code: otp,
      })

      saveSession(session)
      navigate('/member/dashboard', { replace: true })
    } catch (verifyError) {
      setError(getErrorMessage(verifyError))
      setNow(Date.now())
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResend = async () => {
    if (busy || resendLeft > 0) return

    setError('')
    setNotice('')
    setResendLoading(true)

    try {
      const challenge = await resendMemberOtp({ challengeId })
      applyChallenge(challenge, 'Kode OTP baru telah dikirim ke email Anda.')
    } catch (resendError) {
      setError(getErrorMessage(resendError))
    } finally {
      setResendLoading(false)
    }
  }

  const backToForm = () => {
    if (busy) return

    setStep('form')
    setChallengeId('')
    setMaskedEmail('')
    setOtp('')
    setDevCode('')
    setError('')
    setNotice('')
    setCaptchaChecked(false)
    setNow(0)
  }

  const inputClass =
    'h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#40369d] focus:ring-4 focus:ring-[#c7c2f4]/10'

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f6f7f9]">
      <div className="relative hidden w-[43%] flex-col justify-between overflow-hidden bg-[#1d1d47] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-32 -top-32 h-[450px] w-[450px] rounded-full border border-white/[0.07]" />
        <div className="absolute -bottom-32 -left-20 h-[400px] w-[400px] rounded-full border border-[#c7c2f4]/10" />

        <Link to="/" className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1d1d47]">
            <Crown size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-[0.18em]">
              BIRONA
            </h1>
            <p className="text-[9px] font-semibold tracking-[0.25em] text-[#c7c2f4]">
              MEMBER EXPERIENCE
            </p>
          </div>
        </Link>

        <div className="relative z-10 max-w-lg">
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#c7c2f4]">
            Become a Member
          </p>

          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
            Setiap transaksi punya
            <span className="block text-[#c7c2f4]">keuntungannya.</span>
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
                <CheckCircle2 size={18} className="text-[#c7c2f4]" />
                <span className="text-sm text-white/75">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-white/35">
          © {CURRENT_YEAR} BIRONA. All rights reserved.
        </p>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[470px]"
        >
          <Link
            to="/member/login"
            className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-[#1d1d47]"
          >
            <ArrowLeft size={15} />
            Kembali ke halaman login
          </Link>

          <div className="mb-7 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d1d47] text-[#c7c2f4]">
                <Crown size={21} />
              </div>
              <h1 className="text-xl font-extrabold tracking-[0.15em] text-[#1d1d47]">
                BIRONA
              </h1>
            </div>
          </div>

          <div className="mb-7">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#40369d]">
              {step === 'otp' ? 'Email Verification' : 'Create Your Account'}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-[#1d1d47]">
              {step === 'otp'
                ? 'Verifikasi email Anda'
                : 'Daftar sebagai member'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {step === 'otp'
                ? 'Masukkan 6 digit kode OTP yang dikirim ke email Anda untuk menyelesaikan pendaftaran.'
                : 'Lengkapi informasi berikut untuk membuat akun BIRONA Anda. Kode OTP akan dikirim ke email untuk verifikasi.'}
            </p>
          </div>

          {step === 'otp' ? (
            <>
              <form onSubmit={handleVerify} noValidate className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">
                      Kode OTP dikirim ke
                    </p>
                    <p className="truncate text-sm font-bold text-[#1d1d47]">
                      {maskedEmail || 'email Anda'}
                    </p>
                  </div>
                  <MailCheck size={20} className="shrink-0 text-[#40369d]" />
                </div>

                <div>
                  <label
                    htmlFor="otp"
                    className="mb-2 block text-xs font-bold text-slate-700"
                  >
                    Kode OTP
                  </label>

                  <div className="relative">
                    <KeyRound
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="otp"
                      type="text"
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      autoFocus
                      value={otp}
                      onChange={(event) => {
                        setOtp(
                          event.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                        setError('')
                      }}
                      placeholder="Masukkan 6 digit kode"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-center text-lg font-bold tracking-[0.3em] text-slate-800 outline-none transition placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-300 focus:border-[#40369d] focus:ring-4 focus:ring-[#c7c2f4]/10"
                    />
                  </div>
                </div>

                {devCode && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
                    Mode pengembangan: kode OTP{' '}
                    <strong className="tracking-widest">{devCode}</strong>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    {expiresLeft > 0
                      ? `Kode berlaku ${formatClock(expiresLeft)}`
                      : 'Kode sudah kedaluwarsa'}
                  </span>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={busy || resendLeft > 0}
                    className="inline-flex items-center gap-1 font-semibold text-[#40369d] transition hover:text-[#1d1d47] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={13}
                      className={resendLoading ? 'animate-spin' : ''}
                    />
                    {resendLoading
                      ? 'Mengirim...'
                      : resendLeft > 0
                        ? `Kirim ulang (${resendLeft}s)`
                        : 'Kirim ulang kode'}
                  </button>
                </div>

                {notice && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700"
                  >
                    {notice}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-600"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-sm font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#173d6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Buat Akun'}
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </form>

              <button
                type="button"
                onClick={backToForm}
                disabled={busy}
                className="mx-auto mt-5 block text-xs font-semibold text-[#40369d] transition hover:text-[#1d1d47] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Ubah data pendaftaran
              </button>

              <p className="mt-6 text-center text-[10px] leading-5 text-slate-400">
                Jangan bagikan kode OTP kepada siapa pun.
              </p>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserRound
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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

              <div>
                <label
                  htmlFor="phone"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Nomor WhatsApp
                </label>
                <div className="relative">
                  <Phone
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-xs font-bold text-slate-700"
                >
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <input
                  type="checkbox"
                  checked={captchaChecked}
                  onChange={(event) =>
                    setCaptchaChecked(event.target.checked)
                  }
                  className="h-5 w-5 accent-[#1d1d47]"
                />
                <span className="flex-1 text-xs font-medium text-slate-600">
                  Saya bukan robot
                </span>
                <ShieldCheck size={22} className="text-[#1d1d47]" />
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-sm font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#173d6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Mengirim OTP...' : 'Daftar & Kirim OTP'}
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>

              <p className="flex items-center justify-center gap-2 text-center text-[11px] text-slate-400">
                <ShieldCheck size={14} className="shrink-0 text-[#40369d]" />
                Email Anda akan diverifikasi dengan kode OTP saat pendaftaran.
              </p>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            Sudah memiliki akun?{' '}
            <Link
              to="/member/login"
              className="font-bold text-[#40369d] hover:text-[#1d1d47]"
            >
              Masuk sekarang
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
