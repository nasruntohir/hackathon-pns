import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import {
  loginMember,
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

export default function MemberLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const [step, setStep] = useState('credentials')
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: location.state?.email || '',
    password: '',
  })
  const [captchaChecked, setCaptchaChecked] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

  function goToDashboard() {
    const redirect = searchParams.get('redirect')
    const target =
      redirect && redirect.startsWith('/member/')
        ? redirect
        : '/member/dashboard'

    navigate(target, { replace: true })
  }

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

  const handleCredentialsSubmit = async (event) => {
    event.preventDefault()
    if (busy) return

    if (!formData.email || !formData.password) {
      setError('Email dan password wajib diisi.')
      return
    }

    if (!captchaChecked) {
      setError('Silakan konfirmasi verifikasi keamanan terlebih dahulu.')
      return
    }

    setError('')
    setNotice('')
    setIsSubmitting(true)

    try {
      const result = await loginMember({
        email: formData.email.trim(),
        password: formData.password,
      })

      applyChallenge(result, 'Kode OTP telah dikirim ke email Anda.')
      setStep('otp')
      setCaptchaChecked(false)
      setFormData((previous) => ({ ...previous, password: '' }))
    } catch (loginError) {
      setError(getErrorMessage(loginError))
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
      goToDashboard()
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

  const backToCredentials = () => {
    if (busy) return

    setStep('credentials')
    setChallengeId('')
    setMaskedEmail('')
    setOtp('')
    setDevCode('')
    setError('')
    setNotice('')
    setFormData((previous) => ({ ...previous, password: '' }))
    setCaptchaChecked(false)
    setNow(0)
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f6f7f9]">
      {/* Left Visual Panel */}
      <div className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#1d1d47] p-12 text-white lg:flex xl:p-16">
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/[0.07]" />
        <div className="absolute -right-24 -top-24 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
        <div className="absolute -bottom-40 -left-20 h-[450px] w-[450px] rounded-full border border-[#c7c2f4]/10" />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3">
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
        </div>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 max-w-lg"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#c7c2f4]/30 bg-[#c7c2f4]/10 px-4 py-2 text-xs font-semibold text-[#c7c2f4]">
            <Sparkles size={14} />
            Exclusive Member Experience
          </div>

          <h2 className="text-4xl font-bold leading-[1.2] tracking-tight xl:text-5xl">
            Lebih dari sekadar pelanggan.
            <span className="mt-2 block text-[#c7c2f4]">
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

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#c7c2f4] text-[#1d1d47]">
                <Crown size={25} />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-white/55">
              <ShieldCheck size={15} className="text-[#c7c2f4]" />
              Personalized rewards and exclusive benefits
            </div>
          </div>
        </motion.div>

        <p className="relative z-10 text-[11px] text-white/35">
          Ac {CURRENT_YEAR} BIRONA. All rights reserved.
        </p>
      </div>

      {/* Right Login Panel */}
      <div className="relative flex min-h-screen flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="absolute left-0 top-0 h-72 w-72 rounded-full bg-[#c7c2f4]/[0.08] blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 w-full max-w-[440px]"
        >
          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-[#1d1d47]"
          >
            <ArrowLeft size={15} />
            Kembali ke halaman utama
          </Link>

          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d1d47] text-[#c7c2f4]">
                <Crown size={21} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold tracking-[0.15em] text-[#1d1d47]">
                  BIRONA
                </h1>
                <p className="text-[9px] font-semibold tracking-[0.2em] text-[#40369d]">
                  MEMBER EXPERIENCE
                </p>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d1d47]/[0.07] text-[#1d1d47]">
              {step === 'otp' ? <KeyRound size={23} /> : <LockKeyhole size={23} />}
            </div>

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#40369d]">
              {step === 'otp' ? 'Email Verification' : 'Welcome Back'}
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-[#1d1d47]">
              {step === 'otp' ? 'Verifikasi email Anda' : 'Masuk ke akun Anda'}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {step === 'otp'
                ? 'Masukkan 6 digit kode OTP yang dikirim ke email akun member Anda.'
                : 'Masuk untuk melihat poin, benefit, dan riwayat transaksi membership Anda.'}
            </p>
          </div>

          {step === 'otp' ? (
            <>
              <form onSubmit={handleVerify} noValidate className="space-y-5">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">Kode OTP dikirim ke</p>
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
                      size={18}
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
                        setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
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
                  {isSubmitting ? 'Memproses...' : 'Verifikasi & Masuk'}
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </form>

              <button
                type="button"
                onClick={backToCredentials}
                disabled={busy}
                className="mx-auto mt-5 block text-xs font-semibold text-[#40369d] transition hover:text-[#1d1d47] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Gunakan akun lain
              </button>

              <p className="mt-6 text-center text-[10px] leading-5 text-slate-400">
                Jangan bagikan kode OTP kepada siapa pun.
              </p>
            </>
          ) : (
            <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-5">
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
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#40369d] focus:ring-4 focus:ring-[#c7c2f4]/10"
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
                    className="text-[11px] font-semibold text-[#40369d] hover:text-[#1d1d47]"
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
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-[#40369d] focus:ring-4 focus:ring-[#c7c2f4]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1d1d47]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* CAPTCHA Simulation */}
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#c7c2f4]">
                <input
                  type="checkbox"
                  checked={captchaChecked}
                  onChange={(event) => setCaptchaChecked(event.target.checked)}
                  className="h-5 w-5 accent-[#1d1d47]"
                />

                <span className="flex-1 text-xs font-medium text-slate-600">
                  Saya bukan robot
                </span>

                <div className="text-right">
                  <ShieldCheck size={23} className="ml-auto text-[#1d1d47]" />
                  <p className="mt-1 text-[9px] font-bold text-slate-400">
                    BIRONA VERIFY
                  </p>
                </div>
              </label>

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

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-sm font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#173d6c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Memproses...' : 'Kirim Kode OTP'}
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>

              <p className="flex items-center justify-center gap-2 text-center text-[11px] text-slate-400">
                <ShieldCheck size={14} className="shrink-0 text-[#40369d]" />
                Login member dilindungi verifikasi OTP email.
              </p>
            </form>
          )}

          {step === 'credentials' && (
            <>
              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-medium text-slate-400">
                  BELUM MENJADI MEMBER?
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <Link
                to="/member/register"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#1d1d47]/20 bg-white text-sm font-bold text-[#1d1d47] transition hover:border-[#c7c2f4] hover:bg-[#c7c2f4]/[0.06]"
              >
                Daftar Member Baru
                <ArrowRight size={16} />
              </Link>
            </>
          )}

          <p className="mt-8 text-center text-[10px] leading-5 text-slate-400">
            Dengan masuk, Anda menyetujui ketentuan layanan dan kebijakan
            privasi BIRONA.
          </p>
        </motion.div>
      </div>
    </div>
  )
}
