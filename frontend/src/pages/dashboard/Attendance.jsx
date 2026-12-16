import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import {
  Camera,
  CameraOff,
  MapPin,
  Navigation,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  History,
  ShieldCheck,
  ShieldAlert,
  LocateFixed,
  Loader2,
  X,
} from 'lucide-react'
import { getSession, getToken, normalizeRole } from '../auth/birona-auth'
import {
  getAttendanceHistory,
  startAttendance,
  completeAttendance,
} from '../service/attendanceService'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

function currentJakartaMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date())
}

function shiftMonth(month, offset) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function formatWorkDate(value) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`))
}

function attendanceStatusLabel(status) {
  const labels = {
    present: 'Hadir',
    late: 'Terlambat',
    absent: 'Tidak hadir',
    leave: 'Izin',
  }
  return labels[status] || status || 'Tercatat'
}

function requestMotionPermission() {
  if (
    typeof DeviceMotionEvent === 'undefined' ||
    typeof DeviceMotionEvent.requestPermission !== 'function'
  ) {
    return Promise.resolve('granted')
  }

  return DeviceMotionEvent.requestPermission().catch(() => 'denied')
}

function collectMotionSamples(
  duration = 1400,
  motionPermission = 'granted',
) {
  return new Promise((resolve) => {
    const likelyMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (Number(navigator.maxTouchPoints || 0) > 1 &&
        window.matchMedia?.('(pointer: coarse)').matches)

    const supported =
      likelyMobile &&
      'DeviceMotionEvent' in window &&
      motionPermission === 'granted'

    if (!supported) {
      const permissionDenied = motionPermission === 'denied'

      resolve({
        motion_supported: permissionDenied,
        motion_samples: 0,
        motion_confidence: permissionDenied ? 0.04 : 0.5,
        ...(permissionDenied ? { permission_denied: true } : {}),
      })
      return
    }

    const samples = []
    const onMotion = (event) => {
      const acceleration =
        event.accelerationIncludingGravity || event.acceleration

      if (
        acceleration &&
        Number.isFinite(acceleration.x) &&
        Number.isFinite(acceleration.y) &&
        Number.isFinite(acceleration.z)
      ) {
        samples.push(
          Math.hypot(
            acceleration.x,
            acceleration.y,
            acceleration.z,
          ),
        )
      }
    }

    window.addEventListener('devicemotion', onMotion)

    window.setTimeout(() => {
      window.removeEventListener('devicemotion', onMotion)

      if (!samples.length) {
        resolve({
          motion_supported: true,
          motion_samples: 0,
          motion_confidence: 0.04,
        })
        return
      }

      const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length
      const variance =
        samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
        samples.length
      const deviation = Math.sqrt(variance)

      resolve({
        motion_supported: true,
        motion_samples: samples.length,
        motion_confidence: Math.min(1, deviation / 2.5),
      })
    }, duration)
  })
}

export default function Attendance() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const submissionLockRef = useRef(false)

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraLoading, setCameraLoading] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [photo, setPhoto] = useState(null)

  const [location, setLocation] = useState(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')

  const [currentTime, setCurrentTime] = useState(new Date())
  const [submitting, setSubmitting] = useState(false)
  const [attendanceSaved, setAttendanceSaved] = useState(false)
  const [attendanceMode, setAttendanceMode] = useState('check-in')
  const [attendanceCheckedOut, setAttendanceCheckedOut] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [verificationResult, setVerificationResult] = useState(null)

  const [livenessInstruction, setLivenessInstruction] = useState('')
  const [motionProgress, setMotionProgress] = useState('')

  const [leaveOpen, setLeaveOpen] = useState(false)
  const [leaveType, setLeaveType] = useState('Izin')
  const [leaveReason, setLeaveReason] = useState('')

  const [shifts, setShifts] = useState([])
  const [selectedShift, setSelectedShift] = useState('')
  const [historyMonth, setHistoryMonth] = useState(currentJakartaMonth)
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')
  const historyRequestRef = useRef(0)

  const loadAttendanceHistory = useCallback(async () => {
    const requestId = ++historyRequestRef.current
    setHistoryLoading(true)
    setHistoryError('')

    try {
      const rows = await getAttendanceHistory(historyMonth)
      if (requestId === historyRequestRef.current) {
        setAttendanceHistory(Array.isArray(rows) ? rows : [])
      }
    } catch (error) {
      if (requestId === historyRequestRef.current) {
        setHistoryError(error.message || 'Riwayat absensi tidak dapat dimuat.')
      }
    } finally {
      if (requestId === historyRequestRef.current) setHistoryLoading(false)
    }
  }, [historyMonth])

  const refreshTodayAttendance = useCallback(async () => {
    const token = getToken()
    if (!token) return null

    try {
      const response = await fetch(`${API_URL}/api/attendance/today`, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.data) return null

      const attendance = result.data
      setAttendanceSaved(true)
      setAttendanceMode(
        attendance.status === 'leave'
          ? 'leave'
          : attendance.status === 'absent'
            ? 'absent'
            : attendance.check_out
              ? 'done'
              : 'check-out'
      )
      setAttendanceCheckedOut(Boolean(attendance.check_out))
      return attendance
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    loadAttendanceHistory()
  }, [loadAttendanceHistory])

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }, [])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  const startCamera = async () => {
    setCameraLoading(true)
    setCameraError('')
    setPhoto(null)
    setSubmitError('')
    setVerificationResult(null)

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Browser tidak mendukung akses kamera. Gunakan HTTPS atau localhost.')
      }

      stopCamera()

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      setCameraActive(true)
    } catch (error) {
      console.error('Camera error:', error)

      if (error.name === 'NotAllowedError') {
        setCameraError('Akses kamera ditolak. Izinkan kamera melalui pengaturan browser.')
      } else if (error.name === 'NotFoundError') {
        setCameraError('Kamera tidak ditemukan pada perangkat ini.')
      } else {
        setCameraError(error.message || 'Tidak dapat mengakses kamera.')
      }
    } finally {
      setCameraLoading(false)
    }
  }

  const capturePhoto = () => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas || !video.videoWidth) {
      setCameraError('Kamera belum siap. Silakan tunggu sebentar.')
      return
    }

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const context = canvas.getContext('2d')
    context.save()
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    context.restore()

    const stamp = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date())

    const coordinates = location
      ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)} · ±${Math.round(location.accuracy)}m`
      : 'GPS belum terdeteksi'

    const barHeight = Math.max(58, Math.round(canvas.height * 0.11))
    const padding = Math.max(14, Math.round(canvas.width * 0.018))
    const fontSize = Math.max(13, Math.round(canvas.width * 0.017))

    context.fillStyle = 'rgba(8, 10, 32, 0.78)'
    context.fillRect(0, canvas.height - barHeight, canvas.width, barHeight)

    context.fillStyle = '#ffffff'
    context.font = `700 ${fontSize}px sans-serif`
    context.fillText('BIRONA · ABSENSI', padding, canvas.height - barHeight + fontSize + 8, canvas.width - padding * 2)

    context.fillStyle = 'rgba(255,255,255,0.86)'
    context.font = `${Math.max(11, fontSize - 2)}px sans-serif`
    context.fillText(stamp, padding, canvas.height - Math.round(barHeight * 0.32), canvas.width - padding * 2)
    context.fillText(coordinates, padding, canvas.height - padding, canvas.width - padding * 2)

    context.fillStyle = 'rgba(8, 10, 32, 0.6)'
    context.fillRect(padding, padding, Math.max(128, canvas.width * 0.2), Math.max(26, fontSize + 12))
    context.fillStyle = '#ffffff'
    context.font = `700 ${Math.max(11, fontSize - 3)}px sans-serif`
    context.fillText('SELFIE ABSENSI BIRONA', padding + 8, padding + Math.max(17, fontSize + 2))

    const image = canvas.toDataURL('image/jpeg', 0.74)

    setPhoto(image)
    setSubmitError('')
    setVerificationResult(null)
    stopCamera()
  }

  const getLocation = () => {
    setLocationLoading(true)
    setLocationError('')
    setLocation(null)
    setSubmitError('')

    if (!navigator.geolocation) {
      setLocationLoading(false)
      setLocationError('Browser tidak mendukung layanan lokasi.')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(position.timestamp),
        })
        setLocationLoading(false)
      },
      (error) => {
        let message = 'Tidak dapat mendapatkan lokasi perangkat.'

        if (error.code === 1) {
          message = 'Izin lokasi ditolak. Aktifkan izin lokasi pada browser.'
        } else if (error.code === 2) {
          message = 'Lokasi tidak tersedia. Periksa GPS atau koneksi perangkat.'
        } else if (error.code === 3) {
          message = 'Waktu pengambilan lokasi habis. Silakan coba kembali.'
        }

        setLocationError(message)
        setLocationLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    )
  }

  const resetPhoto = () => {
    setPhoto(null)
    setCameraError('')
    setSubmitError('')
  }

  const runSecureAttendance = async (action) => {
    if (submitting || submissionLockRef.current) return

    setSubmitError('')

    if (action === 'check_in') {
      if (attendanceSaved) return
      if (!selectedShift) {
        setSubmitError('Pilih shift yang sesuai sebelum melakukan absensi.')
        return
      }
    } else if (attendanceCheckedOut) {
      return
    }

    if (!photo || !location) {
      setSubmitError('Foto selfie dan lokasi GPS wajib tersedia.')
      return
    }

    const session = getSession()
    const token = getToken()

    if (!session?.user || !token) {
      setSubmitError('Sesi login tidak ditemukan. Silakan login kembali.')
      return
    }

    if (normalizeRole(session.user.role) !== 'karyawan') {
      setSubmitError('Fitur absensi hanya dapat digunakan oleh akun karyawan.')
      return
    }

    submissionLockRef.current = true
    const motionPermissionPromise = requestMotionPermission()

    setSubmitting(true)
    setVerificationResult(null)
    setLivenessInstruction('')
    setMotionProgress('Membuat sesi absensi anti-fraud...')

    try {
      const started = await startAttendance({
        action,
        shiftId: action === 'check_in' ? selectedShift : undefined,
      })

      setLivenessInstruction(started.liveness?.instruction || '')
      setMotionProgress('Ikuti tantangan liveness selama beberapa detik...')

      const motionPermission = await motionPermissionPromise
      const motion = await collectMotionSamples(1400, motionPermission)

      setMotionProgress('Mengirim bukti absensi untuk diverifikasi...')

      const data = await completeAttendance({
        nonce: started.nonce,
        action,
        shiftId: action === 'check_in' ? selectedShift : undefined,
        photoBase64: photo,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
        },
        liveness: {
          challenge_id: started.liveness?.challenge_id,
          instruction: started.liveness?.instruction,
          face_present: true,
          completed_at: new Date().toISOString(),
          ...motion,
        },
        notes:
          action === 'check_in'
            ? 'Absensi melalui aplikasi BIRONA'
            : 'Absen pulang melalui aplikasi BIRONA',
      })

      setVerificationResult(data)
      setLivenessInstruction('')
      setMotionProgress('')
      stopCamera()

      if (action === 'check_in') {
        setAttendanceSaved(true)
        setAttendanceMode('check-out')
        setAttendanceCheckedOut(false)
        setPhoto(null)
        setLocation(null)
      } else {
        setAttendanceSaved(true)
        setAttendanceCheckedOut(true)
        setAttendanceMode('done')
      }
      loadAttendanceHistory()
    } catch (error) {
      console.error('Attendance submission error:', error)

      const reasons = Array.isArray(error?.details?.reasons)
        ? error.details.reasons
        : []

      const alreadyCheckedIn =
        error.code === 'ALREADY_CHECKED_IN' ||
        reasons.some((reason) => /sudah check-in/i.test(reason))

      if (action === 'check_in' && (alreadyCheckedIn || error.code === 'NONCE_ALREADY_USED')) {
        const attendance = await refreshTodayAttendance()
        if (attendance?.check_in || alreadyCheckedIn) {
          setSubmitError('Absensi masuk hari ini sudah tercatat. Check-in hanya dapat dilakukan satu kali per hari; status sudah diperbarui.')
          loadAttendanceHistory()
          return
        }

        if (error.code === 'NONCE_ALREADY_USED') {
          setSubmitError('Sesi absensi ini sudah diproses. Silakan mulai absensi baru.')
          return
        }
      }

      setSubmitError(
        [error.message, ...reasons.filter((item) => item !== error.message)]
          .filter(Boolean)
          .join('\n')
      )
      setLivenessInstruction('')
      setMotionProgress('')
    } finally {
      submissionLockRef.current = false
      setSubmitting(false)
    }
  }

  const submitAttendance = () => runSecureAttendance('check_in')
  const submitCheckOut = () => runSecureAttendance('check_out')

  const submitLeave = async () => {
    if (submitting || submissionLockRef.current) return
    if (!leaveReason.trim()) {
      setSubmitError('Alasan izin wajib diisi.')
      return
    }

    submissionLockRef.current = true
    setSubmitError('')
    setSubmitting(true)

    try {
      const token = getToken()
      const response = await fetch(`${API_URL}/api/attendance/leave`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leave_type: leaveType,
          reason: leaveReason.trim(),
        }),
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Pengajuan izin gagal disimpan.')
      }

      setAttendanceSaved(true)
      setAttendanceMode('leave')
      setLeaveOpen(false)
      setLeaveReason('')
      stopCamera()
      loadAttendanceHistory()
    } catch (error) {
      setSubmitError(error.message || 'Terjadi kesalahan saat mengajukan izin.')
    } finally {
      submissionLockRef.current = false
      setSubmitting(false)
    }
  }

  useEffect(() => {
    refreshTodayAttendance()
  }, [refreshTodayAttendance])

  useEffect(() => {
    async function loadShifts() {
      const token = getToken()
      if (!API_URL || !token) return

      try {
        const response = await fetch(`${API_URL}/api/shifts/templates`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.message || 'Gagal memuat shift.')

        const dayName = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Jakarta',
          weekday: 'short',
        }).format(new Date()).toLowerCase()
        const dayKey = dayName === 'sat' ? 'sat' : dayName === 'sun' ? 'sun' : 'weekday'

        const activeShifts = (result.data || []).filter((shift) => {
          if (shift.is_active === false) return false
          return !shift.days || shift.days[dayKey] === true
        })

        setShifts(activeShifts)
        if (activeShifts.length === 1) setSelectedShift(activeShifts[0].id)
      } catch (err) {
        setSubmitError(err.message)
      }
    }

    loadShifts()
  }, [])

  const formattedDate = currentTime.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const formattedTime = currentTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const canCapture =
    !attendanceCheckedOut &&
    attendanceMode !== 'leave' &&
    attendanceMode !== 'absent' &&
    attendanceMode !== 'done'
  const ready = Boolean(selectedShift && photo && location)
  const checkoutReady = Boolean(photo && location)
  const historySummary = attendanceHistory.reduce(
    (summary, row) => {
      const status = String(row.status || 'present').toLowerCase()
      if (status === 'present' || status === 'late') summary.present += 1
      if (status === 'late') summary.late += 1
      if (status === 'leave') summary.leave += 1
      if (status === 'absent') summary.absent += 1
      return summary
    },
    { present: 0, late: 0, leave: 0, absent: 0 },
  )
  const historyMonthLabel = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${historyMonth}-01T00:00:00Z`))

  return (
    <div className="space-y-6 pb-8">
      {/* HEADER */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[24px] bg-gradient-to-br from-[#25205f] via-[#37318c] to-[#5548bd] p-6 text-white shadow-lg shadow-indigo-950/10 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-indigo-100">
              <ShieldCheck size={13} />
              Employee Attendance
            </div>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Absensi Karyawan
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-relaxed text-indigo-100">
              Pastikan identitas dan lokasi kamu sudah sesuai sebelum melakukan absensi hari ini.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md md:min-w-[220px]">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-100">
              <Clock3 size={15} />
              Waktu Sekarang
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight">
              {formattedTime}
            </p>
            <p className="mt-1 text-xs text-indigo-100">{formattedDate}</p>
          </div>
        </div>
      </motion.section>

      {/* STATUS */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[
          {
            label: 'Sesi',
            ready: Boolean(getToken()),
            text: getToken() ? 'Login aktif' : 'Belum login',
            icon: ShieldCheck,
          },
          {
            label: 'Kamera',
            ready: cameraActive || Boolean(photo),
            text: photo ? 'Foto tersedia' : cameraActive ? 'Kamera aktif' : 'Belum aktif',
            icon: Camera,
          },
          {
            label: 'Lokasi',
            ready: Boolean(location),
            text: location ? 'Lokasi terdeteksi' : 'Belum terdeteksi',
            icon: MapPin,
          },
          {
            label: 'Persiapan',
            ready: ready || attendanceSaved,
            text: attendanceSaved ? 'Absensi tersimpan' : ready ? 'Siap untuk absensi' : 'Menunggu verifikasi',
            icon: ShieldCheck,
          },
        ].map((item) => {
          const Icon = item.icon

          return (
            <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                item.ready ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-[#4940a6]'
              }`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-400">{item.label}</p>
                <p className="mt-1 text-sm font-bold text-[#25245f]">{item.text}</p>
              </div>
              <div className="ml-auto">
                {item.ready ? (
                  <CheckCircle2 size={18} className="text-emerald-500" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                )}
              </div>
            </div>
          )
        })}
      </motion.section>

      {/* MONTHLY ATTENDANCE HISTORY */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.09 }}
        className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#4940a6]">
              <History size={20} />
            </div>
            <div>
              <h2 className="font-bold text-[#25245f]">Riwayat & Rekap Absensi</h2>
                <p className="mt-1 text-xs text-slate-400">Catatan kehadiran bulanan akun Anda.</p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <button
              type="button"
              onClick={() => setHistoryMonth((month) => shiftMonth(month, -1))}
              aria-label="Bulan sebelumnya"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex min-w-[145px] items-center justify-center gap-2 text-sm font-bold capitalize text-[#25245f]">
              <CalendarDays size={16} className="text-[#4940a6]" />
              {historyMonthLabel}
            </div>
            <button
              type="button"
              onClick={() => setHistoryMonth((month) => shiftMonth(month, 1))}
              disabled={historyMonth >= currentJakartaMonth()}
              aria-label="Bulan berikutnya"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4 sm:px-6">
          {[
            { label: 'Hadir', count: historySummary.present, color: 'text-emerald-700 bg-emerald-50' },
            { label: 'Terlambat', count: historySummary.late, color: 'text-amber-700 bg-amber-50' },
            { label: 'Izin', count: historySummary.leave, color: 'text-indigo-700 bg-indigo-50' },
            { label: 'Tidak hadir', count: historySummary.absent, color: 'text-rose-700 bg-rose-50' },
          ].map((item) => (
            <div key={item.label} className={`rounded-xl px-4 py-3 ${item.color}`}>
              <p className="text-[11px] font-semibold opacity-80">{item.label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums">{historyLoading ? '—' : item.count}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
          {historyLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs font-medium text-slate-500">
              <Loader2 size={16} className="animate-spin text-[#4940a6]" />
              Memuat riwayat absensi...
            </div>
          ) : historyError ? (
            <div className="flex flex-col items-center gap-3 py-5 text-center">
              <p className="text-xs text-red-600">{historyError}</p>
              <button type="button" onClick={loadAttendanceHistory} className="text-xs font-bold text-[#4940a6] underline underline-offset-2">
                Coba lagi
              </button>
            </div>
          ) : attendanceHistory.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm font-semibold text-slate-600">Belum ada catatan absensi</p>
              <p className="mt-1 text-xs text-slate-400">Data untuk {historyMonthLabel} akan muncul setelah absensi tercatat.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {[...attendanceHistory].reverse().map((row) => {
                const status = String(row.status || 'present').toLowerCase()
                const statusColor = status === 'absent'
                  ? 'bg-rose-50 text-rose-700'
                  : status === 'leave'
                    ? 'bg-indigo-50 text-indigo-700'
                    : status === 'late'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-emerald-50 text-emerald-700'

                return (
                  <div key={row.work_date} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#25245f]">{formatWorkDate(row.work_date)}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {row.leave_type || row.shift_name || (row.scheduled_start ? `Jadwal ${row.scheduled_start}` : 'Absensi harian')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-medium text-slate-500">
                        {row.check_in ? `Masuk ${row.check_in}` : ''}
                        {row.check_in && row.check_out ? ' · ' : ''}
                        {row.check_out ? `Pulang ${row.check_out}` : ''}
                        {!row.check_in && !row.check_out ? '—' : ''}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusColor}`}>
                        {attendanceStatusLabel(status)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </motion.section>

      {/* MAIN CONTENT */}
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        {/* CAMERA */}
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <Camera size={18} className="text-[#4940a6]" />
                <h2 className="font-bold text-[#25245f]">Verifikasi Kamera</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">Ambil foto sebagai bukti kehadiran.</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-[#4940a6]">
              STEP 01
            </span>
          </div>

          <div className="p-5 sm:p-6">
            <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#15152e]">
              {photo ? (
                <img src={photo} alt="Foto bukti absensi" className="h-full w-full object-cover" />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`h-full w-full object-cover ${cameraActive ? '-scale-x-100' : 'hidden'}`}
                  />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-white">
                        <CameraOff size={30} />
                      </div>
                      <p className="text-sm font-semibold text-white">Kamera belum diaktifkan</p>
                      <p className="mt-2 text-xs text-slate-400">
                        Aktifkan kamera untuk mengambil foto absensi.
                      </p>
                    </div>
                  )}
                </>
              )}

              {cameraActive && !photo && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-4 top-4 rounded-lg bg-black/40 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
                    <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
                    LIVE CAMERA
                  </div>
                  <div className="absolute inset-[12%] rounded-2xl border border-white/40" />
                  <div className="absolute bottom-4 left-0 right-0 text-center text-[10px] font-medium text-white drop-shadow">
                    Pastikan wajah terlihat jelas
                  </div>
                </div>
              )}

              {photo && (
                <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-emerald-500 px-3 py-1.5 text-[10px] font-bold text-white shadow-lg">
                  <CheckCircle2 size={13} />
                  FOTO SIAP DIKIRIM
                </div>
              )}

              {attendanceSaved && (
                <div className="absolute right-3 top-3 rounded-full bg-emerald-500 px-3 py-1.5 text-[10px] font-bold text-white">
                  TERSIMPAN
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <AnimatePresence>
              {cameraError && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs leading-relaxed text-red-600"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {cameraError}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 flex flex-wrap gap-2">
              {!cameraActive && !photo && canCapture && (
                <button
                  onClick={startCamera}
                  disabled={cameraLoading}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#40369d] px-4 text-xs font-bold text-white shadow-lg shadow-indigo-900/15 transition hover:bg-[#302779] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {cameraLoading ? <RefreshCw size={16} className="animate-spin" /> : <Camera size={16} />}
                  {cameraLoading ? 'Mengaktifkan...' : 'Aktifkan Kamera'}
                </button>
              )}

              {cameraActive && (
                <>
                  <button
                    onClick={capturePhoto}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#40369d] px-4 text-xs font-bold text-white transition hover:bg-[#302779]"
                  >
                    <Camera size={16} />
                    Ambil Foto
                  </button>
                  <button
                    onClick={stopCamera}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <CameraOff size={16} />
                    Matikan
                  </button>
                </>
              )}

              {photo && canCapture && (
                <>
                  <button
                    onClick={startCamera}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#40369d] px-4 text-xs font-bold text-white hover:bg-[#302779]"
                  >
                    <RefreshCw size={15} />
                    Ambil Ulang
                  </button>
                  <button
                    onClick={resetPhoto}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl border border-red-100 px-4 text-xs font-semibold text-red-500 hover:bg-red-50"
                  >
                    <X size={15} />
                    Hapus Foto
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.section>

        {/* LOCATION */}
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.17 }}
          className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
            <div>
              <div className="flex items-center gap-2">
                <MapPin size={18} className="text-[#4940a6]" />
                <h2 className="font-bold text-[#25245f]">Verifikasi Lokasi</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">Deteksi posisi perangkat saat ini.</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-[#4940a6]">
              STEP 02
            </span>
          </div>

          <div className="p-5">
            <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#f0efff] to-[#e6e9ff] p-5 text-center">
              <div className="relative mb-4">
                <div className="absolute inset-0 animate-ping rounded-full bg-indigo-300/40" />
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#4940a6] shadow-md">
                  <Navigation size={28} />
                </div>
              </div>
              <p className="text-sm font-bold text-[#25245f]">
                {location ? 'Lokasi berhasil ditemukan' : 'Lokasi perangkat'}
              </p>
              <p className="mt-2 max-w-[230px] text-xs leading-relaxed text-slate-500">
                {location
                  ? 'Koordinat GPS perangkat berhasil diperoleh.'
                  : 'Pastikan izin lokasi browser sudah diaktifkan.'}
              </p>
            </div>

            {location && (
              <div className="mt-4 space-y-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <CheckCircle2 size={15} />
                  Lokasi Terdeteksi
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400">LATITUDE</p>
                  <p className="mt-1 break-all text-xs font-bold text-slate-700">
                    {location.latitude.toFixed(7)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-400">LONGITUDE</p>
                  <p className="mt-1 break-all text-xs font-bold text-slate-700">
                    {location.longitude.toFixed(7)}
                  </p>
                </div>
                <div className="border-t border-emerald-100 pt-3">
                  <p className="text-[10px] text-slate-500">
                    Akurasi GPS: ±{Math.round(location.accuracy)} meter
                  </p>
                </div>
              </div>
            )}

            {locationError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs leading-relaxed text-red-600">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {locationError}
              </div>
            )}

            {canCapture && (
              <button
                onClick={getLocation}
                disabled={locationLoading}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#dcd9fa] bg-[#f5f4ff] text-xs font-bold text-[#40369d] transition hover:bg-[#eae8ff] disabled:opacity-60"
              >
                {locationLoading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <LocateFixed size={16} />
                )}
                {locationLoading
                  ? 'Mendeteksi Lokasi...'
                  : location
                    ? 'Perbarui Lokasi'
                    : 'Deteksi Lokasi Saya'}
              </button>
            )}
          </div>
        </motion.section>

        {/* SHIFT SELECTION */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7774a8]">Pilihan Shift</p>
              <h2 className="mt-1 font-bold text-[#25245f]">Pilih shift untuk absensi masuk</h2>
            </div>
            <label className="text-xs font-bold text-[#25245f] sm:min-w-[260px]">
              Shift Aktif
              <select
                value={selectedShift}
                onChange={(event) => setSelectedShift(event.target.value)}
                disabled={attendanceSaved}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#4128c8] disabled:bg-slate-100"
              >
                <option value="">Pilih shift...</option>
                {shifts.map((shift) => (
                  <option key={shift.id} value={shift.id}>
                    {shift.name} · {String(shift.start_time).replace(':', '.')}–{String(shift.end_time).replace(':', '.')}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {shifts.length === 0 && (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">Belum ada shift aktif untuk hari ini. Hubungi manager.</p>
          )}
          {shifts.length > 0 && (
            <p className="mt-3 text-xs text-slate-500">Check-in tetap dapat dilakukan setelah jam mulai shift; sistem akan mencatat status terlambat.</p>
          )}
        </motion.section>
      </div>

      <motion.section initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
          <h2 className="font-bold text-[#25245f]">Persiapan Absensi</h2>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70 p-5 sm:px-6">
          {submitting && (livenessInstruction || motionProgress) && (
            <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#40369d]">
                <Loader2 size={16} className="animate-spin" />
                Verifikasi anti-fraud berjalan
              </div>
              {livenessInstruction && (
                <p className="mt-2 text-sm font-semibold text-[#25245f]">{livenessInstruction}</p>
              )}
              {motionProgress && (
                <p className="mt-1 text-xs text-slate-500">{motionProgress}</p>
              )}
            </div>
          )}

          {submitError && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold leading-relaxed text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span className="whitespace-pre-line">{submitError}</span>
            </div>
          )}

          {verificationResult && (
            <div className={`mb-4 rounded-xl border p-4 ${
              verificationResult.result === 'ACCEPTED'
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}>
              <div className={`flex items-center gap-2 text-sm font-bold ${
                verificationResult.result === 'ACCEPTED'
                  ? 'text-emerald-700'
                  : 'text-amber-800'
              }`}>
                {verificationResult.result === 'ACCEPTED' ? (
                  <CheckCircle2 size={19} />
                ) : (
                  <ShieldAlert size={19} />
                )}
                {verificationResult.result === 'ACCEPTED'
                  ? 'Absensi terverifikasi'
                  : 'Absensi ditandai untuk ditinjau manager'}
              </div>
              {verificationResult.reasons?.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-800">
                  {verificationResult.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {attendanceSaved ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <CheckCircle2 size={19} />
                  {attendanceMode === 'leave'
                    ? 'Pengajuan izin berhasil!'
                    : attendanceMode === 'absent'
                      ? 'Absensi hari ini tercatat tidak hadir oleh manager.'
                      : attendanceCheckedOut
                        ? 'Absen pulang berhasil!'
                        : 'Absen masuk berhasil!'}
                </div>
              </div>
              {attendanceMode === 'check-out' && !attendanceCheckedOut && (
                <>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Untuk absen pulang, ambil selfie baru dan deteksi lokasi terbaru terlebih dahulu.
                  </p>
                  <button type="button" disabled={!checkoutReady || submitting} onClick={submitCheckOut} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#40369d] px-6 text-xs font-bold text-white disabled:bg-slate-300">
                    <ShieldCheck size={16} />
                    {checkoutReady ? 'Kirim Absen Pulang' : 'Ambil Selfie & Lokasi untuk Pulang'}
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <p className="text-sm font-bold text-[#25245f]">Pilih shift, ambil foto, dan deteksi lokasi.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" disabled={submitting} onClick={() => setLeaveOpen(true)} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-5 text-xs font-bold text-amber-700"><AlertCircle size={16} />Ajukan Izin</button>
                <button disabled={!ready || submitting} onClick={submitAttendance} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#40369d] px-6 text-xs font-bold text-white disabled:bg-slate-300"><ShieldCheck size={16} />{ready ? 'Kirim Absensi' : 'Belum Siap'}</button>
              </div>
            </div>
          )}
        </div>
      </motion.section>

      {leaveOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#100b3d]/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && setLeaveOpen(false)}>
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <h2 className="text-xl font-bold text-[#25245f]">Ajukan Izin</h2>
            <div className="mt-5 space-y-4">
              <label className="block text-xs font-bold text-[#25245f]">Jenis Izin
                <select value={leaveType} onChange={(event) => setLeaveType(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                  <option>Izin</option><option>Sakit</option><option>Cuti</option><option>Dinas Luar</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-[#25245f]">Alasan
                <textarea rows={4} value={leaveReason} onChange={(event) => setLeaveReason(event.target.value)} placeholder="Tuliskan alasan izin..." className="mt-1.5 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLeaveOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-600">Batal</button>
                <button type="button" disabled={submitting} onClick={submitLeave} className="rounded-xl bg-[#40369d] px-4 py-2.5 text-sm font-bold text-white">{submitting ? 'Mengirim...' : 'Kirim Izin'}</button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}
