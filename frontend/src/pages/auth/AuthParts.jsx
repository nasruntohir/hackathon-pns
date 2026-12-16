import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, SquareCheckBig, Eye, EyeOff, Shield, ShieldCheck, Square } from 'lucide-react'

export function LogoMark({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 44 36" className={className} fill="currentColor" aria-hidden="true">
      <path d="M5 2h19c7 0 10.5 3.4 8.6 7.6C31.3 12.6 28 14 23 14H11z" />
      <path d="M10 17h17c7.5 0 11 3.6 8.8 8.4C33.8 29.7 29.5 32 23 32H2c7.5-1.2 12.5-3.7 14.5-7.2C12 24.8 9.2 22 10 17z" />
      <path d="M2 31c11-1.5 20-6 25-13" fill="none" stroke="#ebf2ff" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  )
}

export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fb5f1]'

export function BackLink({ to = '/', className = '' }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      className={`inline-flex items-center gap-3 rounded-md text-base text-[#1c1463] transition-opacity duration-300 hover:opacity-70 ${focusRing} ${className}`}
    >
      <ArrowLeft size={18} />
      Kembali
    </button>
  )
}

// Input kaca: label kecil di atas, ikon di kiri, tombol mata otomatis untuk type="password"
export function GlassField({
  label,
  icon: Icon,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  inputMode,
  autoFocus,
  name,
}) {
  const id = useId()
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block pl-3 text-xs font-medium text-white">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white"
        />
        <input
          id={id}
          name={name}
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          autoFocus={autoFocus}
          className={`fx-input w-full rounded-xl py-3 pl-11 text-sm text-white ${isPassword ? 'pr-12' : 'pr-4'}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
            aria-pressed={show}
            className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/90 transition-colors hover:text-white ${focusRing}`}
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </div>
  )
}

export function CaptchaRow({ checked, onChange }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`fx-glass flex w-full items-center gap-3 rounded-xl px-4 py-4 text-left text-sm text-white transition-colors hover:bg-white/15 ${focusRing}`}
    >
      {checked ? <SquareCheckBig size={20} /> : <Square size={20} />}
      <span className="flex-1">Saya bukan robot</span>
      <ShieldCheck size={20} />
    </button>
  )
}

export function ErrorNote({ children }) {
  if (!children) return null
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-300/40 bg-red-500/25 px-3 py-2 text-xs leading-5 text-red-50"
    >
      {children}
    </p>
  )
}

export function SubmitButton({ children, loading }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={`grad-stat fx-chip flex w-full items-center justify-center gap-2.5 rounded-xl py-4 text-sm font-semibold text-white transition-[filter,transform] duration-300 hover:brightness-125 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 ${focusRing}`}
    >
      {loading ? 'Memproses...' : children}
      {!loading && <ArrowRight size={17} />}
    </button>
  )
}

export function SecureNote({ children }) {
  return (
    <p className="flex items-center justify-center gap-2 text-xs text-[#1c1463]">
      <Shield size={16} className="shrink-0 text-amber-400" />
      {children}
    </p>
  )
}