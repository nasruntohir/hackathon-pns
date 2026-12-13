import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AtSign, Lock, User } from 'lucide-react'
import { register } from './birona-auth'
import {
  BackLink,
  CaptchaRow,
  ErrorNote,
  GlassField,
  SecureNote,
  SubmitButton,
} from './AuthParts'

// Gelombang biru besar yang menyapu dari kiri ke bawah (dibuat manual, mirip frame Figma)
function BigWave() {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    >
      <defs>
        <linearGradient id="rg1" x1="0" y1="0.2" x2="1" y2="1">
          <stop offset="0" stopColor="#5f98d1" />
          <stop offset="0.55" stopColor="#c9dcf0" />
          <stop offset="1" stopColor="#f1f6fb" />
        </linearGradient>
        <linearGradient id="rg2" x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#3f7dbb" />
          <stop offset="0.6" stopColor="#a9c8e6" />
          <stop offset="1" stopColor="#dfeaf6" />
        </linearGradient>
        <linearGradient id="rg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a5ba6" />
          <stop offset="1" stopColor="#4a86c3" />
        </linearGradient>
      </defs>
      <path d="M0 300C230 470 540 640 920 700c190 30 380 60 520 130V900H0z" fill="url(#rg1)" opacity="0.9" />
      <path d="M0 470C260 560 570 690 910 725c210 22 390 70 530 140V900H0z" fill="url(#rg2)" opacity="0.95" />
      <path d="M0 600C210 670 470 770 740 805c240 30 470 5 700-95V900H0z" fill="url(#rg3)" />
      <path d="M980 900C1130 850 1290 775 1440 758V900z" fill="#4a86c3" opacity="0.9" />
    </svg>
  )
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    captcha: false,
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')

    const name = form.name.trim()
    const email = form.email.trim()

    if (!name || !email || !form.password || !form.confirmPassword) {
      setError('Semua kolom wajib diisi.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Format email tidak valid.')
      return
    }
    if (form.password.length < 8) {
      setError('Password minimal terdiri dari 8 karakter.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi password tidak sesuai.')
      return
    }
    if (!form.captcha) {
      setError('Silakan centang verifikasi "Saya bukan robot".')
      return
    }

    setLoading(true)
    try {
      await register({ name, email, password: form.password, confirmPassword: form.confirmPassword })
      navigate('/select-role', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="font-body relative flex min-h-screen flex-col items-center overflow-hidden bg-white px-4 py-6 sm:py-8">
      <BigWave />

      <form onSubmit={handleSubmit} noValidate className="w-full max-w-[26rem]">
        <BackLink to="/" className="mb-6 lg:-ml-24" />

        <div className="grad-brand fx-panel rounded-[32px] p-5 sm:p-6">
          <span className="fx-glass flex h-10 w-10 items-center justify-center rounded-lg text-white">
            <Lock size={18} />
          </span>

          <h1 className="mt-4 text-2xl font-bold text-white">Buat akun baru</h1>
          <p className="mt-1 text-xs text-white">Lengkapi informasi berikut untuk membuat akun.</p>

          <div className="mt-6 space-y-4">
            <GlassField
              label="Nama"
              icon={User}
              name="name"
              autoComplete="name"
              placeholder="Masukkan nama lengkap"
              value={form.name}
              onChange={set('name')}
            />
            <GlassField
              label="Email"
              icon={AtSign}
              name="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={form.email}
              onChange={set('email')}
            />
            <GlassField
              label="Password"
              icon={Lock}
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              value={form.password}
              onChange={set('password')}
            />
            <GlassField
              label="Konfirmasi password"
              icon={Lock}
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Konfirmasi password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
            />
            <CaptchaRow checked={form.captcha} onChange={set('captcha')} />
            <ErrorNote>{error}</ErrorNote>
          </div>

          <p className="mt-5 text-center text-[10px] text-white/55">
            Verifikasi diperlukan untuk keamanan akun.
          </p>
        </div>

        <div className="mt-4">
          <SubmitButton loading={loading}>Daftar sekarang</SubmitButton>
        </div>

        <p className="mt-5 text-center text-xs text-black">
          Sudah memiliki akun?{' '}
          <Link to="/select-role" className="font-bold text-[#0a63c9] hover:underline">
            Login sekarang
          </Link>
        </p>

        <div className="mt-5">
          <SecureNote>Registrasi aman dengan sistem verifikasi</SecureNote>
        </div>
      </form>
    </main>
  )
}