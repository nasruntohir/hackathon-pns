import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AtSign, CircleCheck, KeyRound, Lock, MailCheck, RefreshCw, Shield, User } from 'lucide-react'
import { ROLES, getSession, homePathFor, login, resendOtp, resolveRole, verifyOtp } from './birona-auth'
import {
  BackLink,
  CaptchaRow,
  ErrorNote,
  GlassField,
  LogoMark,
  SecureNote,
  SubmitButton,
} from './AuthParts'

const points = [
  'Pemantauan operasional dalam satu dashboard',
  'Pengelolaan stok dan kebutuhan bahan',
  'Sistem kehadiran karyawan yang terintegrasi',
]

// Gelombang biru muda di pojok kiri bawah panel kiri
function SideWave() {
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

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0)
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const [search] = useSearchParams()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [captcha, setCaptcha] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const [step, setStep] = useState('credentials')
  const [challengeId, setChallengeId] = useState('')
  const [maskedEmail, setMaskedEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [devCode, setDevCode] = useState('')
  const [expiresAt, setExpiresAt] = useState(0)
  const [resendAt, setResendAt] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [now, setNow] = useState(0)

  // Peran bisa datang dari /login/manager, /login?role=manager, atau navigate('/login', { state: { role } })
  const roleKey = resolveRole(params.role || search.get('role') || location.state?.role)
  const role = roleKey ? ROLES[roleKey] : null

  useEffect(() => {
    const session = getSession()
    const sessionRole = resolveRole(session?.user?.role)
    if (session && sessionRole === roleKey) {
      navigate(homePathFor(session.user?.role), { replace: true })
    }
  }, [navigate, roleKey])

  useEffect(() => {
    if (step !== 'otp') return undefined

    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [step])

  if (!role) return <Navigate to="/select-role" replace />

  const expiresLeft = step === 'otp' ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0
  const resendLeft = step === 'otp' ? Math.max(0, Math.ceil((resendAt - now) / 1000)) : 0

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

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setNotice('')

    if (!identifier.trim() || !password) {
      setError('Nama/email dan password wajib diisi.')
      return
    }
    if (!captcha) {
      setError('Silakan centang verifikasi "Saya bukan robot".')
      return
    }

    setLoading(true)
    try {
      const result = await login({ identifier: identifier.trim(), password, role: roleKey })

      if (!result.otpRequired) {
        navigate(homePathFor(result.session.user.role), { replace: true })
        return
      }

      applyChallenge(result, 'Kode OTP telah dikirim ke email anda.')
      setStep('otp')
      setCaptcha(false)
      setPassword('')
      setLoading(false)
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  async function handleVerify(e) {
    e.preventDefault()
    if (loading || resendLoading) return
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

    setLoading(true)
    try {
      const session = await verifyOtp({ challengeId, code: otp, role: roleKey })
      navigate(homePathFor(session.user.role), { replace: true })
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  async function handleResend() {
    if (resendLoading || loading || resendLeft > 0) return
    setError('')
    setNotice('')
    setResendLoading(true)

    try {
      const challenge = await resendOtp({ challengeId })
      applyChallenge(challenge, 'Kode OTP baru telah dikirim ke email anda.')
    } catch (err) {
      setError(err.message)
    } finally {
      setResendLoading(false)
    }
  }

  function backToCredentials() {
    if (loading || resendLoading) return
    setStep('credentials')
    setChallengeId('')
    setMaskedEmail('')
    setOtp('')
    setDevCode('')
    setError('')
    setNotice('')
    setPassword('')
    setCaptcha(false)
    setNow(0)
  }

  return (
    <main className="font-body grid min-h-screen bg-white lg:grid-cols-2">
      {/* Panel kiri (desktop) */}
      <aside className="grad-brand relative hidden flex-col overflow-hidden p-10 text-white lg:flex xl:p-12">
        <div className="relative z-10 flex items-center gap-2">
          <LogoMark className="h-9 w-10 text-white" />
          <span className="text-lg font-bold tracking-tight">BIRONA</span>
        </div>

        <div className="relative z-10 my-auto max-w-lg py-10">
          <span className="fx-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium">
            <Shield size={15} className="text-amber-400" />
            Sistem Manajemen Operasional
          </span>

          <h2 className="mt-8 text-4xl font-bold leading-tight xl:text-[2.6rem]">
            Operasional lebih teratur.
            <span className="block text-[#8fb5f1]">Kerja lebih efisien.</span>
          </h2>

          <p className="mt-7 max-w-md text-xs leading-5 text-white/95 sm:text-sm">
            Kelola kehadiran, persediaan, SOP, dan aktivitas operasional dalam satu platform
            yang dirancang untuk memudahkan tim anda.
          </p>

          <ul className="mt-9 space-y-4">
            {points.map((t) => (
              <li key={t} className="flex items-center gap-3 text-xs font-medium sm:text-sm">
                <CircleCheck size={18} className="shrink-0 text-amber-400" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <SideWave />
        <div className="relative z-10 flex items-center justify-between text-[11px] text-white/85">
          <span>&copy; 2026 BIRONA Management System</span>
          <span>Secure Workspace</span>
        </div>
      </aside>

      {/* Panel kanan */}
      <section className="flex flex-col px-4 py-6 sm:px-8 lg:px-12 lg:py-8">
        <div className="flex items-center justify-between">
          <BackLink to="/select-role" />
          <span className="flex items-center gap-2 text-[#1c1463] lg:hidden">
            <LogoMark className="h-7 w-8" />
            <span className="text-base font-bold">BIRONA</span>
          </span>
        </div>

        <form
          onSubmit={step === 'otp' ? handleVerify : handleSubmit}
          noValidate
          className="mx-auto my-8 w-full max-w-[26rem] lg:my-auto"
        >
          <div className="grad-brand fx-panel rounded-[32px] p-5 sm:p-6">
            <span className="fx-glass flex h-10 w-10 items-center justify-center rounded-lg text-white">
              {step === 'otp' ? <KeyRound size={18} /> : <Lock size={18} />}
            </span>

            {step === 'otp' ? (
              <>
                <h1 className="mt-4 text-2xl font-bold text-white">Verifikasi Email</h1>
                <p className="mt-1 text-xs text-white">
                  Masukkan kode 6 digit yang dikirim ke email akun{' '}
                  <strong className="font-bold text-[#8fb5f1]">{role.label}</strong> anda.
                </p>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-[#1c1463]/70 to-white/10 px-4 py-3 shadow-inner">
                  <div className="min-w-0">
                    <p className="text-[10px] text-white/60">Kode OTP dikirim ke</p>
                    <p className="truncate text-sm font-bold text-white">{maskedEmail || 'email anda'}</p>
                  </div>
                  <MailCheck size={20} className="shrink-0 text-[#8fb5f1]" />
                </div>

                <div className="mt-5 space-y-4">
                  <GlassField
                    label="Kode OTP"
                    icon={KeyRound}
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    placeholder="Masukkan 6 digit kode"
                    value={otp}
                    onChange={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))}
                  />

                  {devCode && (
                    <p className="rounded-lg border border-amber-200/40 bg-amber-300/15 px-3 py-2 text-xs leading-5 text-amber-50">
                      Mode pengembangan: kode OTP{' '}
                      <strong className="tracking-widest">{devCode}</strong>
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-3 text-[11px] text-white/85">
                    <span>{expiresLeft > 0 ? `Kode berlaku ${formatClock(expiresLeft)}` : 'Kode sudah kedaluwarsa'}</span>
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resendLoading || loading || resendLeft > 0}
                      className="inline-flex items-center gap-1 font-semibold text-white underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RefreshCw size={12} className={resendLoading ? 'animate-spin' : ''} />
                      {resendLoading
                        ? 'Mengirim...'
                        : resendLeft > 0
                          ? `Kirim ulang (${resendLeft}s)`
                          : 'Kirim ulang kode'}
                    </button>
                  </div>

                  {notice && (
                    <p
                      role="status"
                      className="rounded-lg border border-emerald-200/30 bg-emerald-400/15 px-3 py-2 text-xs leading-5 text-emerald-50"
                    >
                      {notice}
                    </p>
                  )}
                  <ErrorNote>{error}</ErrorNote>
                </div>

                <p className="mt-5 text-center text-[10px] text-white/55">
                  Jangan bagikan kode OTP kepada siapa pun.
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-2xl font-bold text-white">Selamat datang kembali</h1>
                <p className="mt-1 text-xs text-white">
                  Silakan login ke akun <strong className="font-bold text-[#8fb5f1]">{role.label}</strong>{' '}
                  anda untuk melanjutkan.
                </p>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-gradient-to-r from-[#1c1463]/70 to-white/10 px-4 py-3 shadow-inner">
                  <div>
                    <p className="text-[10px] text-white/60">Login sebagai</p>
                    <p className="text-sm font-bold text-white">{role.label}</p>
                  </div>
                  <span className="fx-glass rounded-md px-2.5 py-0.5 text-[10px] font-medium text-white">
                    {role.badge}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <GlassField
                    label="Nama atau Email"
                    icon={identifier.includes('@') ? AtSign : User}
                    name="identifier"
                    autoComplete="username"
                    placeholder="Masukkan nama atau Email"
                    value={identifier}
                    onChange={setIdentifier}
                  />
                  <GlassField
                    label="Password"
                    icon={Lock}
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={setPassword}
                  />
                  <CaptchaRow checked={captcha} onChange={setCaptcha} />
                  {notice && (
                    <p
                      role="status"
                      className="rounded-lg border border-emerald-200/30 bg-emerald-400/15 px-3 py-2 text-xs leading-5 text-emerald-50"
                    >
                      {notice}
                    </p>
                  )}
                  <ErrorNote>{error}</ErrorNote>
                </div>

                <p className="mt-5 text-center text-[10px] text-white/55">
                  Password benar akan dilanjutkan dengan verifikasi OTP email.
                </p>
              </>
            )}
          </div>

          <div className="mt-4">
            <SubmitButton loading={loading}>
              {step === 'otp' ? 'Verifikasi & Login' : 'Kirim Kode OTP'}
            </SubmitButton>
          </div>

          {step === 'otp' ? (
            <>
              <button
                type="button"
                onClick={backToCredentials}
                disabled={loading || resendLoading}
                className="mx-auto mt-4 block text-xs font-semibold text-[#0a63c9] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                Gunakan akun lain
              </button>
              <div className="mt-5">
                <SecureNote>Verifikasi dua langkah aktif</SecureNote>
              </div>
            </>
          ) : (
            <>
              <p className="mt-5 text-center text-xs text-black">
                Belum memiliki akun?{' '}
                <Link to="/register" className="font-bold text-[#0a63c9] hover:underline">
                  Daftar sekarang
                </Link>
              </p>
              <div className="mt-5">
                <SecureNote>Login aman dengan verifikasi OTP email</SecureNote>
              </div>
            </>
          )}
        </form>
      </section>
    </main>
  )
}