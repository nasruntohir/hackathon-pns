import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
  XCircle,
} from 'lucide-react'
import { getToken } from '../auth/birona-auth'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

function todayWIB() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
  }).format(new Date())
}

async function requestAttendance(date) {
  const token = getToken()
  const response = await fetch(`${API_URL}/api/attendance?date=${encodeURIComponent(date)}`, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  const result = await response.json().catch(() => ({}))
  if (!response.ok || result.success === false) {
    throw new Error(result.message || 'Data kehadiran gagal dimuat.')
  }
  return Array.isArray(result.data) ? result.data : []
}

function statusLabel(status) {
  if (status === 'present') return 'Hadir'
  if (status === 'late') return 'Terlambat'
  if (status === 'leave') return 'Izin'
  if (status === 'absent') return 'Tidak Hadir'
  return status || '-'
}

export default function ManagerAttendance() {
  const [date, setDate] = useState(todayWIB)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [absentOpen, setAbsentOpen] = useState(false)
  const [employees, setEmployees] = useState([])
  const [absentEmployee, setAbsentEmployee] = useState('')
  const [absentNotes, setAbsentNotes] = useState('')
  const [savingAbsent, setSavingAbsent] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setRows(await requestAttendance(date))
    } catch (err) {
      setError(err.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [date])

  useEffect(() => {
    async function loadEmployees() {
      const token = getToken()
      try {
        const response = await fetch(`${API_URL}/api/employees`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        })
        const result = await response.json().catch(() => ({}))
        if (response.ok) {
          setEmployees((result.data || []).filter((employee) => employee.is_active !== false))
        }
      } catch {
        setEmployees([])
      }
    }
    loadEmployees()
  }, [])

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return rows.filter((row) =>
      !keyword ||
      String(row.employee_name || '').toLowerCase().includes(keyword) ||
      String(row.employee_id || '').toLowerCase().includes(keyword),
    )
  }, [rows, search])

  const presentCount = rows.filter((row) => row.status === 'present').length
  const lateCount = rows.filter((row) => row.status === 'late').length
  const leaveCount = rows.filter((row) => row.status === 'leave').length
  const absentCount = rows.filter((row) => row.status === 'absent').length

  async function submitAbsent() {
    if (!absentEmployee) {
      setError('Pilih karyawan terlebih dahulu.')
      return
    }

    setSavingAbsent(true)
    setError('')

    try {
      const token = getToken()
      const response = await fetch(`${API_URL}/api/attendance/absent`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          employee_id: absentEmployee,
          date,
          notes: absentNotes.trim() || 'Diinput oleh manager',
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Gagal mencatat ketidakhadiran.')
      }

      setAbsentOpen(false)
      setAbsentEmployee('')
      setAbsentNotes('')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingAbsent(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4a86c3]">Absensi Tim</p>
          <h1 className="mt-1 text-2xl font-bold text-[#1c1463] sm:text-3xl">Kehadiran Karyawan</h1>
          <p className="mt-1 text-sm text-slate-500">Pantau hasil selfie, lokasi GPS, dan jam masuk karyawan.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#1c1463] shadow-sm">
            <CalendarDays size={17} className="text-[#4a86c3]" />
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setAbsentOpen(true)}
            className="rounded-xl bg-[#3b32a4] px-4 py-2.5 text-sm font-bold text-white shadow-md"
          >
            Input Tidak Hadir
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
          <p className="text-xs font-semibold text-green-700">Hadir Tepat Waktu</p>
          <p className="mt-2 text-2xl font-bold text-green-800">{presentCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
          <p className="text-xs font-semibold text-amber-700">Terlambat</p>
          <p className="mt-2 text-2xl font-bold text-amber-800">{lateCount}</p>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-xs font-semibold text-blue-700">Izin</p>
          <p className="mt-2 text-2xl font-bold text-blue-800">{leaveCount}</p>
        </div>
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
          <p className="text-xs font-semibold text-red-700">Tidak Hadir</p>
          <p className="mt-2 text-2xl font-bold text-red-800">{absentCount}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_rgba(28,20,99,0.08)]">
        <div className="border-b border-slate-100 p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama karyawan..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/15"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat data kehadiran...</div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center text-slate-500">
            <Clock3 size={34} />
            <p className="mt-3 text-sm font-bold">Belum ada data absensi pada tanggal ini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Karyawan</th>
                  <th className="px-5 py-3">Jam Masuk</th>
                  <th className="px-5 py-3">Jam Pulang</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Lokasi</th>
                  <th className="px-5 py-3 text-right">Foto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => (
                  <tr key={`${row.work_date}-${row.employee_id}`} className="text-sm text-slate-700">
                    <td className="px-5 py-4">
                      <p className="font-bold text-[#1c1463]">{row.employee_name || '-'}</p>
                      <p className="mt-0.5 text-xs text-slate-500">ID: {row.employee_id}</p>
                    </td>
                    <td className="px-5 py-4">{row.check_in || '-'}</td>
                    <td className="px-5 py-4">{row.check_out || '-'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${row.status === 'late' ? 'bg-amber-100 text-amber-700' : row.status === 'leave' ? 'bg-blue-100 text-blue-700' : row.status === 'absent' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                        {statusLabel(row.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {row.location ? (
                        <div className="flex items-start gap-1.5 text-xs">
                          <MapPin size={14} className="mt-0.5 shrink-0 text-[#4a86c3]" />
                          <div>
                            <p>{Number(row.location.latitude).toFixed(5)}, {Number(row.location.longitude).toFixed(5)}</p>
                            <p className="mt-0.5 text-slate-400">Akurasi ±{Math.round(row.location.accuracy)} m</p>
                          </div>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {row.photo?.url ? (
                        <button
                          type="button"
                          onClick={() => setSelectedPhoto(row.photo.url)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#4128c8]/30 px-3 py-2 text-xs font-bold text-[#4128c8] hover:bg-[#eef1ff]"
                        >
                          <Camera size={14} /> Lihat
                        </button>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedPhoto && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#100b3d]/70 p-4" onMouseDown={(event) => event.target === event.currentTarget && setSelectedPhoto(null)}>
          <div className="relative max-h-[85vh] max-w-[500px] overflow-hidden rounded-2xl bg-white p-2 shadow-2xl">
            <button type="button" onClick={() => setSelectedPhoto(null)} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow" aria-label="Tutup foto">
              <XCircle size={19} />
            </button>
            <img src={selectedPhoto} alt="Foto absensi karyawan" className="max-h-[80vh] max-w-full rounded-xl object-contain" />
          </div>
        </div>
      )}

      {absentOpen && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-black/30 p-4"
          onMouseDown={(event) => event.target === event.currentTarget && setAbsentOpen(false)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-bold text-[#1c1463]">Catat Ketidakhadiran</h2>
            <p className="mt-1 text-sm text-slate-500">Isi form berikut untuk mencatat ketidakhadiran karyawan.</p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700">Karyawan</label>
              <select
                value={absentEmployee}
                onChange={(event) => setAbsentEmployee(event.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm shadow-sm focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/15"
              >
                <option value="">Pilih karyawan...</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700">Catatan</label>
              <textarea
                value={absentNotes}
                onChange={(event) => setAbsentNotes(event.target.value)}
                placeholder="Opsional, isi jika perlu"
                className="mt-1 block w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm shadow-sm focus:border-[#4128c8] focus:ring-2 focus:ring-[#4128c8]/15"
                rows={3}
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setAbsentOpen(false)}
                className="inline-flex w-full justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={submitAbsent}
                disabled={savingAbsent}
                className="inline-flex w-full justify-center rounded-xl bg-[#4128c8] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#513dcf] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingAbsent ? 'Menyimpan...' : 'Simpan Ketidakhadiran'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
