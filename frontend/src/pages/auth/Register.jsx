
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, UserPlus } from 'lucide-react'

export default function Register() {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    captcha: false,
  })

  const [error, setError] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!form.name.trim() || !form.email.trim() || !form.password || !form.confirmPassword) {
      setError('Semua kolom wajib diisi.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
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
      setError('Silakan lakukan verifikasi CAPTCHA.')
      return
    }

    setError('Registrasi belum terhubung ke server Laravel.')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-5 py-12">
      <div className="w-full max-w-lg">
        <button
          onClick={() => navigate('/')}
          className="mb-7 flex items-center gap-2 text-sm text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Kembali
        </button>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#163a6b] text-white">
              <UserPlus size={26} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Buat Akun Baru
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Lengkapi informasi berikut untuk membuat akun.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'name', label: 'Nama Lengkap', type: 'text', placeholder: 'Masukkan nama lengkap' },
              { key: 'email', label: 'Email', type: 'email', placeholder: 'nama@email.com' },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {field.label}
                </label>

                <input
                  type={field.type}
                  value={form[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            ))}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Konfirmasi Password
              </label>

              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Masukkan ulang password"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <input
                type="checkbox"
                checked={form.captcha}
                onChange={(e) => setForm({ ...form, captcha: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />

              <span className="text-sm text-slate-700">
                Saya bukan robot
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#163a6b] py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:bg-blue-800 active:scale-[0.98]"
            >
              Daftar Sekarang
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            Sudah memiliki akun?{' '}
            <Link to="/select-role" className="font-semibold text-blue-700 hover:underline">
              Login sekarang
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
