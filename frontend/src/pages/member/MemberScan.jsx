import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock3,
  Crown,
  Gift,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  Sparkles,
  Upload,
  X,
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

function extractQrToken(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''

  try {
    const url = new URL(raw)
    const token = url.searchParams.get('token')
    if (token) return token.trim()
  } catch {
  }

  return /^[A-Za-z0-9_-]{16,}$/.test(raw) ? raw : ''
}

function cameraErrorMessage(error) {
  const detail = `${error?.name || ''} ${error?.message || ''} ${
    typeof error === 'string' ? error : ''
  }`.toLowerCase()

  if (
    detail.includes('notallowed') ||
    detail.includes('permission') ||
    detail.includes('denied')
  ) {
    return 'Akses kamera ditolak. Izinkan kamera di browser, lalu coba lagi atau unggah foto QR.'
  }

  if (
    detail.includes('notfound') ||
    detail.includes('devicesnotfound') ||
    detail.includes('no camera') ||
    detail.includes('device not found')
  ) {
    return 'Kamera tidak ditemukan. Gunakan opsi unggah foto QR.'
  }

  if (
    detail.includes('notreadable') ||
    detail.includes('could not start video') ||
    detail.includes('in use')
  ) {
    return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut atau unggah foto QR.'
  }

  return 'Gagal memulai kamera. Pastikan izin kamera diberikan, atau unggah foto QR.'
}

const READER_ELEMENT_ID = 'member-qr-reader'
const FILE_READER_ELEMENT_ID = 'member-qr-file-reader'

export default function MemberScan() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [session, setSession] = useState(null)
  const [member, setMember] = useState(null)
  const [claimResult, setClaimResult] = useState(null)
  const [isScanning, setIsScanning] = useState(Boolean(token))
  const [isClaiming, setIsClaiming] = useState(false)
  const [error, setError] = useState('')

  const [scannerOpen, setScannerOpen] = useState(false)
  const [scannerStarting, setScannerStarting] = useState(false)
  const [scannerActive, setScannerActive] = useState(false)
  const [fileScanning, setFileScanning] = useState(false)
  const scannerRef = useRef(null)
  const fileInputRef = useRef(null)
  const scanLockRef = useRef(false)
  const lastInvalidQrRef = useRef({ text: '', at: 0 })

  const stopScanner = async () => {
    const scanner = scannerRef.current
    scannerRef.current = null
    if (!scanner) return

    try {
      await scanner.stop()
    } catch {}

    try {
      scanner.clear()
    } catch {}
  }

  const handleTokenDecoded = async (decodedText) => {
    if (scanLockRef.current) return

    const nextToken = extractQrToken(decodedText)
    if (!nextToken) {
      const now = Date.now()
      const previous = lastInvalidQrRef.current

      if (previous.text !== decodedText || now - previous.at > 2500) {
        lastInvalidQrRef.current = { text: decodedText, at: now }
        setError('QR yang dipindai bukan QR meja BIRONA yang valid.')
      }
      return
    }

    scanLockRef.current = true

    try {
      await stopScanner()
      setScannerOpen(false)
      setScannerActive(false)
      setError('')
      navigate(`/member/scan?token=${encodeURIComponent(nextToken)}`, {
        replace: true,
      })
    } finally {
      scanLockRef.current = false
    }
  }

  const startCameraScanner = async () => {
    if (scannerStarting || scannerActive) return

    setError('')
    setScannerStarting(true)
    setScannerOpen(true)

    await new Promise((resolve) => window.setTimeout(resolve, 60))

    try {
      const scanner = new Html5Qrcode(READER_ELEMENT_ID, {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      })

      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.max(
              140,
              Math.floor(Math.min(width, height) * 0.72)
            )
            return { width: size, height: size }
          },
          aspectRatio: 1,
        },
        (decodedText) => {
          void handleTokenDecoded(decodedText)
        },
        () => {}
      )

      setScannerActive(true)
    } catch (cameraError) {
      await stopScanner()
      setScannerOpen(false)
      setScannerActive(false)
      setError(cameraErrorMessage(cameraError))
    } finally {
      setScannerStarting(false)
    }
  }

  const closeCameraScanner = async () => {
    await stopScanner()
    setScannerOpen(false)
    setScannerActive(false)
    setScannerStarting(false)
  }

  const handleFileSelect = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || fileScanning) return

    await stopScanner()
    setScannerOpen(false)
    setScannerActive(false)
    setError('')
    setFileScanning(true)

    let fileScanner = null

    try {
      fileScanner = new Html5Qrcode(FILE_READER_ELEMENT_ID, {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      })

      const decodedText = await fileScanner.scanFile(file, false)
      const nextToken = extractQrToken(decodedText)

      if (!nextToken) {
        setError('QR pada gambar bukan QR meja BIRONA yang valid.')
        return
      }

      navigate(`/member/scan?token=${encodeURIComponent(nextToken)}`, {
        replace: true,
      })
    } catch {
      setError(
        'QR tidak terbaca dari gambar. Coba gunakan foto QR yang lebih jelas.'
      )
    } finally {
      if (fileScanner) {
        try {
          fileScanner.clear()
        } catch {}
      }
      setFileScanning(false)
    }
  }

  const resetToScanner = async () => {
    await stopScanner()
    setSession(null)
    setMember(null)
    setClaimResult(null)
    setError('')
    setIsScanning(false)
    setScannerOpen(false)
    setScannerActive(false)
    setScannerStarting(false)
    navigate('/member/scan', { replace: true })
  }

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
      setIsScanning(true)
      setError('')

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

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current
      scannerRef.current = null
      if (!scanner) return

      scanner
        .stop()
        .catch(() => {})
        .finally(() => {
          try {
            scanner.clear()
          } catch {}
        })
    }
  }, [])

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
          className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-slate-500 transition hover:text-[#1d1d47]"
        >
          <ArrowLeft size={15} />
          Kembali ke dashboard
        </Link>

        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1d1d47] text-[#c7c2f4]">
            <ScanLine size={24} />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#40369d]">
              QR Check-in
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1d1d47] sm:text-3xl">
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
        <div className="relative overflow-hidden bg-[#1d1d47] p-6 text-white sm:p-8">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -right-5 -top-8 h-40 w-40 rounded-full border border-[#c7c2f4]/15" />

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
                  {isScanning || scannerStarting
                    ? 'Memeriksa QR...'
                    : scannerActive
                      ? 'Arahkan kamera ke QR meja'
                      : 'QR belum terbaca'}
                </h2>
              )}
            </div>

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#c7c2f4]/15 text-[#e5c782]">
              {isScanning || scannerStarting || fileScanning ? (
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
            <div>
              <div className="rounded-2xl border border-dashed border-[#c7c2f4] bg-slate-50 p-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1d1d47] text-[#c7c2f4]">
                  <QrCode size={28} />
                </div>

                <h3 className="mt-4 text-center text-base font-bold text-[#1d1d47]">
                  Scan QR di meja Anda
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-center text-xs leading-5 text-slate-500">
                  Arahkan kamera ke QR meja BIRONA, atau unggah foto QR dari
                  galeri.
                </p>

                {scannerOpen ? (
                  <div className="mt-5">
                    <div className="relative mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-[#15152e]">
                      <div
                        id={READER_ELEMENT_ID}
                        className="min-h-[260px] w-full overflow-hidden"
                      />

                      {(scannerStarting || !scannerActive) && (
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#15152e]/70 text-center text-xs text-white">
                          <Loader2 size={24} className="animate-spin" />
                          {scannerStarting
                            ? 'Menyiapkan kamera...'
                            : 'Menunggu kamera...'}
                        </div>
                      )}
                    </div>

                    <p className="mt-3 text-center text-[11px] text-slate-500">
                      Posisikan QR di dalam kotak pemindaian.
                    </p>

                    <button
                      type="button"
                      onClick={closeCameraScanner}
                      disabled={scannerStarting}
                      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                    >
                      <X size={15} />
                      Tutup Kamera
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={startCameraScanner}
                      disabled={fileScanning}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-xs font-bold text-white transition hover:bg-[#173d6c] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Camera size={16} />
                      Mulai Scan Kamera
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={fileScanning}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {fileScanning ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Upload size={16} />
                      )}
                      {fileScanning ? 'Membaca QR...' : 'Unggah Foto QR'}
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <div id={FILE_READER_ELEMENT_ID} className="hidden" />
              </div>
            </div>
          )}

          {session && !claimResult && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Kode Klaim
                  </p>
                  <p className="mt-2 font-mono text-2xl font-extrabold tracking-[0.2em] text-[#1d1d47]">
                    {session.claim_code}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock3 size={12} />
                    Berlaku sampai {formatTime(session.expires_at)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#c7c2f4]/30 bg-[#c7c2f4]/[0.08] p-4">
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
                  className="mt-0.5 shrink-0 text-[#40369d]"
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
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1d1d47] text-sm font-bold text-white shadow-lg shadow-[#1d1d47]/15 transition hover:bg-[#173d6c] disabled:cursor-not-allowed disabled:opacity-60"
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

              <h3 className="mt-5 text-lg font-bold text-[#1d1d47]">
                Klaim berhasil
              </h3>
              <p className="mt-2 text-xs text-slate-500">
                Anda mendapatkan {claimResult.points_claimed} poin dari Meja{' '}
                {session?.table_number}.
              </p>

              <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[10px] text-slate-400">Saldo poin</p>
                  <p className="mt-1 text-xl font-extrabold text-[#1d1d47]">
                    {Number(claimResult.points_balance)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#c7c2f4]/10 p-4">
                  <p className="text-[10px] text-[#9a7331]">Tier</p>
                  <p className="mt-1 text-xl font-extrabold text-[#8d692c]">
                    {claimResult.tier}
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Link
                  to="/member/dashboard"
                  className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#1d1d47] text-xs font-bold text-white transition hover:bg-[#173d6c]"
                >
                  Lihat Dashboard
                </Link>
                <button
                  type="button"
                  onClick={resetToScanner}
                  disabled={scannerStarting}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw size={14} />
                  Scan QR Lain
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
