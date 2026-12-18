import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AtSign, CircleCheck, Lock, Shield } from 'lucide-react'
import { ROLES, getSession, homePathFor, login, resolveRole } from './birona-auth'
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

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const [search] = useSearchParams()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [captcha, setCaptcha] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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

  if (!role) return <Navigate to="/select-role" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')

    if (!identifier.trim() || !password) {
      setError('Email dan password wajib diisi.')
      return
    }
    if (!captcha) {
      setError('Silakan centang verifikasi "Saya bukan robot".')
      return
    }

    setLoading(true)
    try {
      const session = await login({ identifier: identifier.trim(), password, role: roleKey })
      navigate(homePathFor(session.user.role), { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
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

        <div className="mx-auto my-8 w-full max-w-[26rem] lg:my-auto">
          {roleKey === 'manager' && (
            <div className="mb-4 rounded-2xl border border-[#4a86c3]/25 bg-white/85 p-3.5 shadow-sm backdrop-blur">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4a86c3]">
                <Shield size={14} className="shrink-0" />
                Akun Manager
              </div>
              <div className="mt-3 grid gap-2 text-xs">
                <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-[#f4f8ff] px-3 py-2">
                  <span className="text-[10px] font-medium text-slate-500">Email</span>
                  <span className="break-all font-mono font-semibold text-[#1c1463]">
                    manager@birona.id
                  </span>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-[#f4f8ff] px-3 py-2">
                  <span className="text-[10px] font-medium text-slate-500">Password</span>
                  <span className="break-all font-mono font-semibold text-[#1c1463]">
                    Manager
                  </span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="w-full">
          <div className="grad-brand fx-panel rounded-[32px] p-5 sm:p-6">
            <span className="fx-glass flex h-10 w-10 items-center justify-center rounded-lg text-white">
              <Lock size={18} />
            </span>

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
                label="Email"
                icon={AtSign}
                name="identifier"
                type="email"
                autoComplete="username"
                placeholder="Masukkan email"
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
              <ErrorNote>{error}</ErrorNote>
            </div>
          </div>

          <div className="mt-4">
            <SubmitButton loading={loading}>Masuk</SubmitButton>
          </div>

          {roleKey !== 'karyawan' && (
            <>
              <p className="mt-5 text-center text-xs text-black">
                Akun Manager/Karyawan dibuat oleh Manager.
              </p>
              <p className="mt-2 text-center text-xs text-black">
                Ingin bergabung sebagai Member?{' '}
                <Link to="/member/register" className="font-bold text-[#0a63c9] hover:underline">
                  Daftar sekarang
                </Link>
              </p>
            </>
          )}
          <div className="mt-5">
            <SecureNote>Login aman dengan email dan password</SecureNote>
          </div>
          </form>
        </div>
      </section>
    </main>
  )
}
