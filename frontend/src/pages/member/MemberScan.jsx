import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Crown,
  Gift,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  Sparkles,
} from 'lucide-react'
import { getErrorMessage } from '../service/api'
import {
  claimPoints,
  getMe,
  scanQr,
  updateCachedMember,
} from '../service/memberService'

function formatTime(value) {
  if (!value) return '-'

  return new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function MemberScan() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [session, setSession] = useState(null)
  const [member, setMember] = useState(null)
  const [claimResult, setClaimResult] = useState(null)
  const [isScanning, setIsScanning] = useState(Boolean(token))
  const [isClaiming, setIsClaiming] = useState(false)
  const [error, setError] = useState(
    token ? '' : 'QR tidak valid. Silakan scan ulang QR di meja Anda.'
  )

  const startScan = async () => {
    if (!token) {
      setError('QR tidak valid. Silakan scan ulang QR di meja Anda.')
      return
    }

    setIsScanning(true)
    setError('')
    setClaimResult(null)

    try {
      const result = await scanQr(token)
      setSession(result)
      setMember(await getMe())
    } catch (scanError) {
      setSession(null)
      setError(getErrorMessage(scanError))
    } finally {
      setIsScanning(false)
    }
  }

  useEffect(() => {
    if (!token) return undefined

    let active = true

    const loadInitialScan = async () => {
      try {
        const result = await scanQr(token)
        if (!active) return

        setSession(result)

        const latest = await getMe()
        if (active) setMember(latest)
      } catch (scanError) {
        if (active) {
          setSession(null)
          setError(getErrorMessage(scanError))
        }
      } finally {
        if (active) setIsScanning(false)
      }
    }

    loadInitialScan()

    return () => {
      active = false
    }
  }, [token])

  const handleClaim = async () => {
    if (!session?.claim_code) return

    setIsClaiming(true)
    setError('')

    try {
      const result = await claimPoints({
        claim_code: session.claim_code,
      })

      setClaimResult(result)

      const latest = await getMe()
      setMember(latest)
      updateCachedMember(latest)
    } catch (claimError) {
      setError(getErrorMessage(claimError))
    } finally {
      setIsClaiming(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Link
          to="/member/dashboard"
          className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-slate-500 transition hover:text-[#102b50]"
        >
          <ArrowLeft size={15} />
          Kembali ke dashboard
        </Link>

        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#102b50] text-[#e6c77f]">
            <ScanLine size={24} />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#b18c45]">
              QR Check-in
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#102b50] sm:text-3xl">
              Scan Meja BIRONA
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Klaim poin membership dari kunjungan Anda hari ini.
            </p>
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="relative overflow-hidden bg-[#102b50] p-6 text-white sm:p-8">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -right-5 -top-8 h-40 w-40 rounded-full border border-[#d7b56d]/15" />

          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-[#e5c782]">
                <QrCode size={16} />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
                  BIRONA Table Check-in
                </span>
              </div>

              {session ? (
                <>
                  <h2 className="mt-4 text-3xl font-extrabold tracking-wide">
                    Meja {session.table_number}
                  </h2>
                  <p className="mt-1 text-xs text-blue-100/60">
                    Cabang {session.branch} · Kode klaim berlaku sampai{' '}
                    {formatTime(session.expires_at)}
                  </p>
                </>
              ) : (
                <h2 className="mt-4 text-xl font-bold">
                  {isScanning ? 'Memeriksa QR...' : 'QR belum terbaca'}
                </h2>
              )}
            </div>

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#d7b56d]/15 text-[#e5c782]">
              {isScanning ? (
                <Loader2 size={30} className="animate-spin" />
              ) : (
                <Crown size={30} />
              )}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs leading-5 text-red-600">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {!token && (
            <div className="rounded-xl bg-slate-50 p-5 text-center">
              <QrCode size={30} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-bold text-[#102b50]">
                QR tidak valid
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Silakan scan QR yang tersedia di meja Anda.
              </p>
            </div>
          )}

          {session && !claimResult && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Kode Klaim
                  </p>
                  <p className="mt-2 font-mono text-2xl font-extrabold tracking-[0.2em] text-[#102b50]">
                    {session.claim_code}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock3 size={12} />
                    Berlaku sampai {formatTime(session.expires_at)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#d7b56d]/30 bg-[#d7b56d]/[0.08] p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9a7331]">
                    Reward
                  </p>
                  <p className="mt-2 text-3xl font-extrabold text-[#8d692c]">
                    +10 <span className="text-sm">Poin</span>
                  </p>
                  <p className="mt-1 text-[10px] text-[#9a7331]">
                    Saldo saat ini {Number(member?.points_balance || 0)} poin
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4">
                <Sparkles
                  size={16}
                  className="mt-0.5 shrink-0 text-[#a47e37]"
                />
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Anda juga dapat mengirim kode klaim di atas ke chatbot
                  BIRONA untuk mendapatkan poin. Satu kode hanya dapat
                  digunakan satu kali.
                </p>
              </div>

              <button
                type="button"
                onClick={handleClaim}
                disabled={isClaiming}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b50] text-sm font-bold text-white shadow-lg shadow-[#102b50]/15 transition hover:bg-[#173d6c] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isClaiming ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Gift size={18} />
                )}
                {isClaiming ? 'Memproses klaim...' : 'Klaim 10 Poin'}
              </button>
            </div>
          )}

          {claimResult && (
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={34} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#102b50]">
                Klaim berhasil
              </h3>
              <p className="mt-2 text-xs text-slate-500">
                Anda mendapatkan {claimResult.points_claimed} poin dari Meja{' '}
                {session?.table_number}.
              </p>

              <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[10px] text-slate-400">Saldo poin</p>
                  <p className="mt-1 text-xl font-extrabold text-[#102b50]">
                    {Number(claimResult.points_balance)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#d7b56d]/10 p-4">
                  <p className="text-[10px] text-[#9a7331]">Tier</p>
                  <p className="mt-1 text-xl font-extrabold text-[#8d692c]">
                    {claimResult.tier}
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Link
                  to="/member/dashboard"
                  className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#102b50] text-xs font-bold text-white transition hover:bg-[#173d6c]"
                >
                  Lihat Dashboard
                </Link>
                <button
                  type="button"
                  onClick={startScan}
                  disabled={isScanning}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    size={14}
                    className={isScanning ? 'animate-spin' : ''}
                  />
                  Scan Ulang
                </button>
              </div>
            </div>
          )}

          {session && !claimResult && (
            <button
              type="button"
              onClick={startScan}
              disabled={isScanning || isClaiming}
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[11px] font-bold text-slate-500 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                size={13}
                className={isScanning ? 'animate-spin' : ''}
              />
              Muat ulang kode klaim
            </button>
          )}
        </div>
      </motion.section>
    </div>
  )
}
